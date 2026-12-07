import { starterGiftIdeas, type GiftRegistryItem } from "@/config/gifts";

const localPreviewClaimedIds = new Set<string>();

export function resetLocalGiftClaimsForTests() {
  localPreviewClaimedIds.clear();
}

export interface GiftServiceOptions {
  webhookUrl?: string;
  webhookSecret?: string;
  isProduction?: boolean;
  fetchImpl?: typeof fetch;
}

export interface GiftRegistrySnapshot {
  mode: "sheets" | "preview";
  items: GiftRegistryItem[];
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
    return {
      mode: "preview",
      items: starterGiftIdeas.map((item) => ({
        ...item,
        claimed: localPreviewClaimedIds.has(item.id),
      })),
    };
  }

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
    });

    if (!response.ok) {
      throw new Error("Upstream HTTP error");
    }

    const data = (await response.json()) as {
      ok?: boolean;
      items?: GiftRegistryItem[];
    };

    if (data.ok && Array.isArray(data.items)) {
      return {
        mode: "sheets",
        items: data.items,
      };
    }
  } catch {
    // Fall back to starter list if upstream temporarily unreachable
  }

  return {
    mode: "preview",
    items: starterGiftIdeas.map((item) => ({
      ...item,
      claimed: localPreviewClaimedIds.has(item.id),
    })),
  };
}

export type ToggleGiftOutcome =
  | { ok: true; mode: "sheets" | "preview" }
  | { ok: false; error: string };

export async function toggleAnonymousGiftClaim(
  giftId: string,
  claimed: boolean,
  options: GiftServiceOptions = {}
): Promise<ToggleGiftOutcome> {
  const cleanId = giftId.trim();
  if (!cleanId) {
    return { ok: false, error: "Regalo inválido." };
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
      if (claimed) {
        localPreviewClaimedIds.add(cleanId);
      } else {
        localPreviewClaimedIds.delete(cleanId);
      }
      return { ok: true, mode: "preview" };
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
      body: JSON.stringify({
        action: "toggle_gift",
        secret: webhookSecret,
        giftId: cleanId,
        claimed,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: "No pudimos actualizar la lista en este momento.",
      };
    }

    const rawText = await response.text();
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText) as { ok?: boolean };
        if (parsed.ok === false) {
          return {
            ok: false,
            error: "No se pudo guardar el cambio en la lista.",
          };
        }
      } catch {
        // Ignore HTML wrapper bodies on HTTP 200 redirect
      }
    }

    return { ok: true, mode: "sheets" };
  } catch {
    return {
      ok: false,
      error: "Error de conexión al marcar el regalo. Intentá de nuevo.",
    };
  }
}
