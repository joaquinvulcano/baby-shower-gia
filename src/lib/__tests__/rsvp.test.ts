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
      expect(result.data.attendance).toBe("yes");
    }
  });

  it("rejects empty or 1-char names with warm Spanish feedback", () => {
    const result = parseRsvpInput({ ...validPayload, fullName: "A" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors.fullName).toBeDefined();
    }
  });

  it("requires a valid phone/WhatsApp number with at least 8 digits so the venue can be sent later", () => {
    const result = parseRsvpInput({ ...validPayload, whatsapp: "1234" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.fieldErrors.whatsapp).toBeDefined();
    }
  });

  it("blocks spam submissions when honeypot is filled", () => {
    const result = parseRsvpInput({
      ...validPayload,
      honeypot: "https://spam.example",
    });
    expect(result.success).toBe(false);
  });
});

describe("Google Sheets webhook delivery (sendRsvpPayload)", () => {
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

  it("posts JSON with secret and redirect:follow to Google Apps Script when URL is configured", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ ok: true }),
    });

    const response = await sendRsvpPayload(cleanData, {
      webhookUrl: "https://script.google.com/macros/s/abc/exec",
      webhookSecret: "gia-secret",
      isProduction: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.mode).toBe("sheets");
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [calledUrl, init] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe("https://script.google.com/macros/s/abc/exec");
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("follow");

    const sentBody = JSON.parse(init.body);
    expect(sentBody.secret).toBe("gia-secret");
    expect(sentBody.fullName).toBe("Lucas Fernández");
    expect(sentBody.messageForGia).toBe("Qué alegría enorme por ustedes.");
  });

  it("returns an error instead of silently dropping data if webhookUrl is missing in production", async () => {
    const response = await sendRsvpPayload(cleanData, {
      webhookUrl: "",
      webhookSecret: "",
      isProduction: true,
    });

    expect(response.ok).toBe(false);
    if (!response.ok) {
      expect(response.error).toContain("planilla");
    }
  });

  it("allows local preview mode when webhookUrl is missing outside production", async () => {
    const response = await sendRsvpPayload(cleanData, {
      webhookUrl: "",
      webhookSecret: "",
      isProduction: false,
    });

    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.mode).toBe("preview");
    }
  });

  it("handles upstream Google Apps Script errors gracefully", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ ok: false, error: "Unauthorized" }),
    });

    const response = await sendRsvpPayload(cleanData, {
      webhookUrl: "https://script.google.com/macros/s/abc/exec",
      webhookSecret: "wrong-secret",
      isProduction: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(response.ok).toBe(false);
  });
});
