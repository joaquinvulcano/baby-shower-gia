import { describe, expect, it, vi, beforeEach } from "vitest";
import { parseRsvpInput, sendRsvpPayload, type RsvpInput } from "@/lib/rsvp";

describe("RSVP validation (parseRsvpInput)", () => {
  const validPayload: RsvpInput = {
    fullName: "Martina Gómez",
    attendance: "yes",
    guestsCount: 2,
    whatsapp: "11 5544-3322",
    dietaryNotes: "Sin TACC",
    messageForGia: "Gia hermosa, te esperamos con muchos abrazos.",
    honeypot: "",
  };

  it("accepts a valid guest confirmation and trims whitespace", () => {
    const result = parseRsvpInput({
      ...validPayload,
      fullName: "  Martina Gómez  ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.fullName).toBe("Martina Gómez");
      expect(result.data.guestsCount).toBe(2);
    }
  });

  it("rejects empty or 1-char names", () => {
    const result = parseRsvpInput({ ...validPayload, fullName: "A" });
    expect(result.success).toBe(false);
  });

  it("requires a valid WhatsApp number with at least 8 digits", () => {
    const result = parseRsvpInput({ ...validPayload, whatsapp: "1234" });
    expect(result.success).toBe(false);
  });

  it("blocks spam submissions when honeypot is filled", () => {
    const result = parseRsvpInput({
      ...validPayload,
      honeypot: "https://spam.example",
    });
    expect(result.success).toBe(false);
  });
});

describe("Cloudflare Worker D1 RSVP delivery (sendRsvpPayload)", () => {
  const cleanData = {
    fullName: "Lucas Fernández",
    attendance: "yes" as const,
    guestsCount: 1,
    whatsapp: "+54 9 11 4455 6677",
    dietaryNotes: "",
    messageForGia: "Qué alegría enorme por ustedes.",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("posts JSON with X-Api-Secret to Cloudflare Worker /rsvps when configured", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ ok: true, id: "uuid-1" }),
    });

    const response = await sendRsvpPayload(cleanData, {
      workerUrl: "https://gia-api.workers.dev",
      workerSecret: "cf-secret",
      isProduction: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.mode).toBe("d1");
    }
    expect(fetchMock).toHaveBeenCalledWith(
      "https://gia-api.workers.dev/rsvps",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Secret": "cf-secret",
        },
      })
    );
  });

  it("returns an error instead of silently dropping data if workerUrl is missing in production", async () => {
    const response = await sendRsvpPayload(cleanData, {
      workerUrl: "",
      workerSecret: "",
      isProduction: true,
    });

    expect(response.ok).toBe(false);
  });

  it("allows local preview mode outside production", async () => {
    const response = await sendRsvpPayload(cleanData, {
      workerUrl: "",
      workerSecret: "",
      isProduction: false,
    });

    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.mode).toBe("preview");
    }
  });
});
