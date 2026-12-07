import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  fetchGiftRegistry,
  toggleAnonymousGiftClaim,
  resetLocalGiftClaimsForTests,
} from "@/lib/gifts";

describe("Anonymous Gift Registry (fetchGiftRegistry & toggleAnonymousGiftClaim)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetLocalGiftClaimsForTests();
  });

  it("returns starter gift ideas in local preview mode and toggles claim anonymously", async () => {
    const initial = await fetchGiftRegistry({ webhookUrl: "" });
    expect(initial.items.length).toBeGreaterThan(0);
    expect(initial.mode).toBe("preview");

    const targetId = initial.items[0].id;
    expect(initial.items[0].claimed).toBe(false);

    const claimResult = await toggleAnonymousGiftClaim(targetId, true, {
      webhookUrl: "",
      isProduction: false,
    });
    expect(claimResult.ok).toBe(true);

    const afterClaim = await fetchGiftRegistry({ webhookUrl: "" });
    const updatedItem = afterClaim.items.find((item) => item.id === targetId);
    expect(updatedItem?.claimed).toBe(true);
  });

  it("fetches live gift statuses from Google Sheets webhook when configured", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        items: [
          {
            id: "gift-1",
            category: "Paseo y descanso",
            title: "Manta de algodón pima",
            note: "Tonos neutros o rosita viejo",
            claimed: true,
          },
        ],
      }),
    });

    const registry = await fetchGiftRegistry({
      webhookUrl: "https://script.google.com/macros/s/abc/exec",
      webhookSecret: "gia-secret",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(registry.mode).toBe("sheets");
    expect(registry.items).toHaveLength(1);
    expect(registry.items[0].claimed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("action=gifts");
  });

  it("sends anonymous claim payload without any guest identity fields to Google Sheets", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ ok: true }),
    });

    const outcome = await toggleAnonymousGiftClaim("gift-1", true, {
      webhookUrl: "https://script.google.com/macros/s/abc/exec",
      webhookSecret: "gia-secret",
      isProduction: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(outcome.ok).toBe(true);
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(init.body);
    expect(body).toEqual({
      action: "toggle_gift",
      secret: "gia-secret",
      giftId: "gift-1",
      claimed: true,
    });
    expect(body.name).toBeUndefined();
    expect(body.email).toBeUndefined();
  });
});
