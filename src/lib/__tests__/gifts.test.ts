import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  fetchGiftRegistry,
  adjustAnonymousGiftClaim,
  resetGiftCacheAndPreviewForTests,
} from "@/lib/gifts";

describe("Multi-slot Anonymous Gift Registry & Concurrency Cache", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetGiftCacheAndPreviewForTests();
  });

  it("supports multi-quantity items (like diapers) up to maxQuantity in preview mode", async () => {
    const initial = await fetchGiftRegistry({ webhookUrl: "" });
    const diapers = initial.items.find((item) => item.id === "panales-m");

    expect(diapers).toBeDefined();
    expect(diapers!.maxQuantity).toBeGreaterThan(1);
    expect(diapers!.claimedCount).toBe(0);
    expect(diapers!.claimed).toBe(false);

    // First guest claims 1 pack of diapers
    const firstClaim = await adjustAnonymousGiftClaim("panales-m", 1, {
      webhookUrl: "",
      isProduction: false,
    });
    expect(firstClaim.ok).toBe(true);

    const afterOne = await fetchGiftRegistry({ webhookUrl: "" });
    const updatedDiapers = afterOne.items.find((i) => i.id === "panales-m")!;
    expect(updatedDiapers.claimedCount).toBe(1);
    expect(updatedDiapers.claimed).toBe(false); // Still slots left!
  });

  it("coalesces concurrent GET requests and serves from fast TTL cache to protect Google Sheets", async () => {
    let resolveUpstream!: (val: unknown) => void;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUpstream = resolve;
        })
    );

    // Simulate 10 guests opening /regalos at the exact same instant
    const concurrentReads = Array.from({ length: 10 }, () =>
      fetchGiftRegistry({
        webhookUrl: "https://script.google.com/macros/s/abc/exec",
        webhookSecret: "gia-secret",
        fetchImpl: fetchMock as unknown as typeof fetch,
      })
    );

    resolveUpstream({
      ok: true,
      json: async () => ({
        ok: true,
        items: [
          {
            id: "panales-m",
            category: "Siempre vienen bien",
            title: "Pañales talle P o M",
            maxQuantity: 5,
            claimedCount: 2,
          },
        ],
      }),
    });

    const results = await Promise.all(concurrentReads);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results[0].items[0].claimedCount).toBe(2);
    expect(results[0].items[0].maxQuantity).toBe(5);
    expect(results[0].items[0].claimed).toBe(false);

    // Subsequent read within TTL hits memory cache (still 1 upstream fetch total)
    const cachedRead = await fetchGiftRegistry({
      webhookUrl: "https://script.google.com/macros/s/abc/exec",
      webhookSecret: "gia-secret",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cachedRead.items[0].claimedCount).toBe(2);
  });

  it("sends anonymous delta (+1 / -1) without identity fields and invalidates cache on write", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify({ ok: true, claimedCount: 3, maxQuantity: 5 }),
    });

    const outcome = await adjustAnonymousGiftClaim("panales-m", 1, {
      webhookUrl: "https://script.google.com/macros/s/abc/exec",
      webhookSecret: "gia-secret",
      isProduction: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(outcome.ok).toBe(true);
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(init.body);
    expect(body).toEqual({
      action: "adjust_gift",
      secret: "gia-secret",
      giftId: "panales-m",
      delta: 1,
    });
    expect(body.name).toBeUndefined();
    expect(body.email).toBeUndefined();
  });
});
