import { starterGiftIdeas, type GiftRegistryItem } from "@/config/gifts";

const localPreviewClaimCounts = new Map<string, number>();

export function resetGiftPreviewForTests() {
  localPreviewClaimCounts.clear();
}

export interface GiftServiceOptions {
  workerUrl?: string;
  workerSecret?: string;
  isProduction?: boolean;
  fetchImpl?: typeof fetch;
}

export interface GiftRegistrySnapshot {
  mode: "d1" | "preview";
  items: GiftRegistryItem[];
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
  const workerUrl = (
    options.workerUrl ??
    process.env.WORKER_API_URL ??
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const workerSecret = (
    options.workerSecret ??
    process.env.WORKER_API_SECRET ??
    ""
  ).trim();
  const fetchFn = options.fetchImpl ?? fetch;

  if (!workerUrl) {
    return buildPreviewSnapshot();
  }

  const response = await fetchFn(`${workerUrl}/gifts`, {
    method: "GET",
    headers: {
      "X-Api-Secret": workerSecret,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });

  if (!response.ok) {
    throw new Error(`Worker HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    items?: GiftRegistryItem[];
  };

  if (!data.ok || !Array.isArray(data.items)) {
    throw new Error("Invalid Worker gifts payload");
  }

  return {
    mode: "d1",
    items: data.items,
  };
}

export type AdjustGiftOutcome =
  | {
      ok: true;
      mode: "d1" | "preview";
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

  const workerUrl = (
    options.workerUrl ??
    process.env.WORKER_API_URL ??
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const workerSecret = (
    options.workerSecret ??
    process.env.WORKER_API_SECRET ??
    ""
  ).trim();
  const isProduction =
    options.isProduction ?? process.env.NODE_ENV === "production";
  const fetchFn = options.fetchImpl ?? fetch;

  if (!workerUrl) {
    if (!isProduction) {
      const seed = starterGiftIdeas.find((s) => s.id === cleanId);
      const maxQty = seed?.maxQuantity ?? 1;
      const current = localPreviewClaimCounts.get(cleanId) ?? 0;
      if (delta === 1 && current >= maxQty) {
        return {
          ok: false,
          error: "Este regalo ya completó todos sus lugares disponibles.",
        };
      }
      const next = Math.max(0, Math.min(maxQty, current + delta));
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
      error: "Todavía falta configurar la conexión con el servidor de regalos.",
    };
  }

  try {
    const response = await fetchFn(
      `${workerUrl}/gifts/${encodeURIComponent(cleanId)}/claim`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": workerSecret,
        },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({ delta }),
      }
    );

    const parsed = (await response.json()) as {
      ok?: boolean;
      error?: string;
      claimedCount?: number;
      maxQuantity?: number;
    };

    if (!response.ok || parsed.ok === false) {
      return {
        ok: false,
        error:
          parsed.error === "FULL"
            ? "Justo otra persona acaba de completar el último lugar de este regalo."
            : "No se pudo guardar el cambio en la lista.",
      };
    }

    return {
      ok: true,
      mode: "d1",
      claimedCount: parsed.claimedCount,
      maxQuantity: parsed.maxQuantity,
    };
  } catch {
    return {
      ok: false,
      error: "Error de conexión al marcar el regalo. Intentá de nuevo.",
    };
  }
}
