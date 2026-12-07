import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  fetchGiftRegistry,
  adjustAnonymousGiftClaim,
  resetGiftPreviewForTests,
} from "@/lib/gifts";

describe("Cloudflare Worker D1 Gift Registry Client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetGiftPreviewForTests();
  });

  it("supports multi-quantity items (like diapers) up to maxQuantity in local preview mode", async () => {
    const initial = await fetchGiftRegistry({ workerUrl: "" });
    const diapers = initial.items.find((item) => item.id === "panales-m");

    expect(diapers).toBeDefined();
    expect(diapers!.maxQuantity).toBeGreaterThan(1);
    expect(diapers!.claimedCount).toBe(0);

    const firstClaim = await adjustAnonymousGiftClaim("panales-m", 1, {
      workerUrl: "",
      isProduction: false,
    });
    expect(firstClaim.ok).toBe(true);

    const afterOne = await fetchGiftRegistry({ workerUrl: "" });
    const updatedDiapers = afterOne.items.find((i) => i.id === "panales-m")!;
    expect(updatedDiapers.claimedCount).toBe(1);
    expect(updatedDiapers.claimed).toBe(false);
  });

  it("fetches gifts from Cloudflare Worker D1 endpoint with X-Api-Secret header", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        mode: "d1",
        items: [
          {
            id: "panales-m",
            category: "Siempre vienen bien",
            title: "Pañales talle P o M",
            maxQuantity: 5,
            claimedCount: 2,
            claimed: false,
          },
        ],
      }),
    });

    const snapshot = await fetchGiftRegistry({
      workerUrl: "https://gia-api.workers.dev",
      workerSecret: "cf-secret",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(snapshot.mode).toBe("d1");
    expect(snapshot.items[0].claimedCount).toBe(2);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://gia-api.workers.dev/gifts",
      expect.objectContaining({
        method: "GET",
        headers: { "X-Api-Secret": "cf-secret" },
      })
    );
  });

  it("posts atomic delta (+1 / -1) to Cloudflare Worker /gifts/:id/claim", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, mode: "d1", claimedCount: 3, maxQuantity: 5 }),
    });

    const outcome = await adjustAnonymousGiftClaim("panales-m", 1, {
      workerUrl: "https://gia-api.workers.dev",
      workerSecret: "cf-secret",
      isProduction: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(outcome.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://gia-api.workers.dev/gifts/panales-m/claim",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": "cf-secret",
        },
        body: JSON.stringify({ delta: 1 }),
      })
    );
  });
});
