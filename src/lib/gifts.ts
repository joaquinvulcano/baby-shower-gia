import { starterGiftIdeas, type GiftRegistryItem } from "@/config/gifts";

const CACHE_TTL_MS = 15_000;

const localPreviewClaimCounts = new Map<string, number>();
let cachedSnapshot: GiftRegistrySnapshot | null = null;
let cacheExpiresAt = 0;
let inFlightRequest: Promise<GiftRegistrySnapshot> | null = null;

export function resetGiftCacheAndPreviewForTests() {
  localPreviewClaimCounts.clear();
  cachedSnapshot = null;
  cacheExpiresAt = 0;
  inFlightRequest = null;
}

export interface GiftServiceOptions {
  webhookUrl?: string;
  webhookSecret?: string;
  isProduction?: boolean;
  bypassCache?: boolean;
  fetchImpl?: typeof fetch;
}

export interface GiftRegistrySnapshot {
  mode: "sheets" | "preview";
  items: GiftRegistryItem[];
}

interface RawUpstreamGiftItem {
  id: string;
  category?: string;
  title: string;
  note?: string;
  claimed?: boolean;
  maxQuantity?: number;
  claimedCount?: number;
}

function normalizeGiftItem(raw: RawUpstreamGiftItem): GiftRegistryItem {
  const maxQty =
    typeof raw.maxQuantity === "number" &&
    Number.isFinite(raw.maxQuantity) &&
    raw.maxQuantity >= 1
      ? Math.floor(raw.maxQuantity)
      : 1;

  let count = 0;
  if (
    typeof raw.claimedCount === "number" &&
    Number.isFinite(raw.claimedCount)
  ) {
    count = Math.max(0, Math.min(maxQty, Math.floor(raw.claimedCount)));
  } else if (raw.claimed) {
    count = maxQty;
  }

  return {
    id: String(raw.id).trim(),
    category: String(raw.category || "Ideas").trim(),
    title: String(raw.title).trim(),
    note: raw.note ? String(raw.note).trim() : undefined,
    maxQuantity: maxQty,
    claimedCount: count,
    claimed: count >= maxQty,
  };
}

function buildPreviewSnapshot(): GiftRegistrySnapshot {
  return {
    mode: "preview",
    items: starterGiftIdeas.map((seed) => {
      const count = Math.max(
        0,
        Math.min(seed.maxQuantity, localPreviewClaimCounts.get(seed.id) ?? 0)
      );
      return {
        ...seed,
        claimedCount: count,
        claimed: count >= seed.maxQuantity,
      };
    }),
  };
}

export async function fetchGiftRegistry(
  options: GiftServiceOptions = {}
): Promise<GiftRegistrySnapshot> {
  const webhookUrl = (
    options.webhookUrl ??
    process.env.SHEETS_WEBHOOK_URL ??
    ""
  ).trim();
  const webhookSecret = (
    options.webhookSecret ??
    process.env.SHEETS_WEBHOOK_SECRET ??
    ""
  ).trim();
  const fetchFn = options.fetchImpl ?? fetch;

  if (!webhookUrl) {
    return buildPreviewSnapshot();
  }

  const now = Date.now();
  if (!options.bypassCache && cachedSnapshot && now < cacheExpiresAt) {
    return cachedSnapshot;
  }

  if (!options.bypassCache && inFlightRequest) {
    return inFlightRequest;
  }

  const requestPromise = (async (): Promise<GiftRegistrySnapshot> => {
    try {
      const url = new URL(webhookUrl);
      url.searchParams.set("action", "gifts");
      if (webhookSecret) {
        url.searchParams.set("secret", webhookSecret);
      }

      const response = await fetchFn(url.toString(), {
        method: "GET",
        redirect: "follow",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        throw new Error(`Upstream HTTP ${response.status}`);
      }

      const data = (await response.json()) as {
        ok?: boolean;
        items?: RawUpstreamGiftItem[];
      };

      if (data.ok && Array.isArray(data.items)) {
        const snapshot: GiftRegistrySnapshot = {
          mode: "sheets",
          items: data.items.map(normalizeGiftItem),
        };
        cachedSnapshot = snapshot;
        cacheExpiresAt = Date.now() + CACHE_TTL_MS;
        return snapshot;
      }
    } catch {
      // Serve stale snapshot if available so bursts never break the page
      if (cachedSnapshot) {
        return cachedSnapshot;
      }
    }

    return buildPreviewSnapshot();
  })();

  inFlightRequest = requestPromise;
  try {
    return await requestPromise;
  } finally {
    if (inFlightRequest === requestPromise) {
      inFlightRequest = null;
    }
  }
}

export type AdjustGiftOutcome =
  | {
      ok: true;
      mode: "sheets" | "preview";
      claimedCount?: number;
      maxQuantity?: number;
    }
  | { ok: false; error: string };

export async function adjustAnonymousGiftClaim(
  giftId: string,
  delta: 1 | -1,
  options: GiftServiceOptions = {}
): Promise<AdjustGiftOutcome> {
  const cleanId = giftId.trim();
  if (!cleanId || (delta !== 1 && delta !== -1)) {
    return { ok: false, error: "Solicitud inválida." };
  }

  const webhookUrl = (
    options.webhookUrl ??
    process.env.SHEETS_WEBHOOK_URL ??
    ""
  ).trim();
  const webhookSecret = (
    options.webhookSecret ??
    process.env.SHEETS_WEBHOOK_SECRET ??
    ""
  ).trim();
  const isProduction =
    options.isProduction ?? process.env.NODE_ENV === "production";
  const fetchFn = options.fetchImpl ?? fetch;

  if (!webhookUrl) {
    if (!isProduction) {
      const seed = starterGiftIdeas.find((s) => s.id === cleanId);
      const maxQty = seed?.maxQuantity ?? 1;
      const current = localPreviewClaimCounts.get(cleanId) ?? 0;
      const next = Math.max(0, Math.min(maxQty, current + delta));

      if (delta === 1 && current >= maxQty) {
        return {
          ok: false,
          error: "Este regalo ya completó todos sus lugares disponibles.",
        };
      }

      localPreviewClaimCounts.set(cleanId, next);
      return {
        ok: true,
        mode: "preview",
        claimedCount: next,
        maxQuantity: maxQty,
      };
    }

    return {
      ok: false,
      error:
        "Todavía falta conectar la planilla de regalos. Probá en un ratito.",
    };
  }

  try {
    const response = await fetchFn(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(9000),
      body: JSON.stringify({
        action: "adjust_gift",
        secret: webhookSecret,
        giftId: cleanId,
        delta,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: "No pudimos actualizar la lista en este momento.",
      };
    }

    let upstreamCount: number | undefined;
    let upstreamMax: number | undefined;

    const rawText = await response.text();
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText) as {
          ok?: boolean;
          error?: string;
          claimedCount?: number;
          maxQuantity?: number;
        };
        if (parsed.ok === false) {
          // Force cache refresh so user gets latest counts on next read
          cacheExpiresAt = 0;
          return {
            ok: false,
            error:
              parsed.error === "FULL"
                ? "Justo otra persona acaba de completar el último lugar de este regalo."
                : "No se pudo guardar el cambio en la lista.",
          };
        }
        upstreamCount = parsed.claimedCount;
        upstreamMax = parsed.maxQuantity;
      } catch {
        // Ignore HTML wrapper bodies on HTTP 200 redirect
      }
    }

    // Update cached snapshot immediately so subsequent readers get fresh counts without waiting
    if (cachedSnapshot) {
      cachedSnapshot = {
        ...cachedSnapshot,
        items: cachedSnapshot.items.map((item) => {
          if (item.id !== cleanId) return item;
          const nextMax = upstreamMax ?? item.maxQuantity;
          const nextCount =
            typeof upstreamCount === "number"
              ? upstreamCount
              : Math.max(0, Math.min(nextMax, item.claimedCount + delta));
          return {
            ...item,
            maxQuantity: nextMax,
            claimedCount: nextCount,
            claimed: nextCount >= nextMax,
          };
        }),
      };
      cacheExpiresAt = Date.now() + CACHE_TTL_MS;
    } else {
      cacheExpiresAt = 0;
    }

    return {
      ok: true,
      mode: "sheets",
      claimedCount: upstreamCount,
      maxQuantity: upstreamMax,
    };
  } catch {
    return {
      ok: false,
      error: "Error de conexión al marcar el regalo. Intentá de nuevo.",
    };
  }
}
