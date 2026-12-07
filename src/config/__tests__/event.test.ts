import { describe, expect, it } from "vitest";
import {
  eventConfig,
  resolveEventDetails,
  type EventConfig,
} from "@/config/event";

describe("eventConfig & resolveEventDetails", () => {
  it("exposes Gia, Julieta & Joaquín, Feb 7 event date, Jan 24 RSVP deadline, and clean copy", () => {
    expect(eventConfig.babyName).toBe("Gia");
    expect(eventConfig.parents).toBe("Julieta & Joaquín");
    expect(eventConfig.schedule.rsvpDeadline).toBe("Domingo 24 de enero");

    const resolved = resolveEventDetails(eventConfig);
    expect(resolved.isDateConfirmed).toBe(true);
    expect(resolved.dateHeadline).toBe("Domingo 7 de febrero");
    expect(resolved.rsvpDeadline).toBe("Domingo 24 de enero");
    expect(resolved.isLocationConfirmed).toBe(false);
    expect(resolved.locationHeadline).toContain("confirmar");

    const letterCopy = eventConfig.welcomeLetter.join(" ");
    expect(letterCopy).not.toMatch(/un rato/i);
    expect(letterCopy).toMatch(/domingo 7 de febrero/i);

    expect(resolved.locationNote).not.toMatch(/Saber cuántos vamos a ser/i);
  });

  it("activates Google Maps quick access as soon as venue and mapUrl are provided", () => {
    const withMapOnly: EventConfig = {
      ...eventConfig,
      location: {
        ...eventConfig.location,
        venueName: "Salón Botánico",
        address: "Av. Libertador 1234",
        mapUrl: "https://maps.google.com/?q=Salon+Botanico",
      },
    };

    const resolved = resolveEventDetails(withMapOnly);
    expect(resolved.isLocationConfirmed).toBe(true);
    expect(resolved.locationHeadline).toBe("Salón Botánico");
    expect(resolved.addressLabel).toBe("Av. Libertador 1234");
    expect(resolved.mapUrl).toBe("https://maps.google.com/?q=Salon+Botanico");
  });
});
