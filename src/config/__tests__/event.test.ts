import { describe, expect, it } from "vitest";
import {
  eventConfig,
  resolveEventDetails,
  type EventConfig,
} from "@/config/event";

describe("eventConfig & resolveEventDetails", () => {
  it("exposes Gia and Julieta & Joaquín in Save the Date mode by default", () => {
    expect(eventConfig.babyName).toBe("Gia");
    expect(eventConfig.parents).toBe("Julieta & Joaquín");

    const resolved = resolveEventDetails(eventConfig);
    expect(resolved.isDateConfirmed).toBe(false);
    expect(resolved.dateHeadline).toBe("Primera semana de febrero");
    expect(resolved.isLocationConfirmed).toBe(false);
    expect(resolved.locationHeadline).toContain("confirmar");
    expect(eventConfig.gifts.enabled).toBe(false);
  });

  it("switches automatically to confirmed mode once exactDate and venueName are set", () => {
    const confirmedConfig: EventConfig = {
      ...eventConfig,
      schedule: {
        ...eventConfig.schedule,
        exactDate: "Sábado 6 de febrero",
        exactTime: "17:00 hs",
      },
      location: {
        ...eventConfig.location,
        venueName: "Jardín Los Olivos",
        address: "Av. Libertador 1234",
        mapUrl: "https://maps.google.com/?q=Jardin+Los+Olivos",
      },
    };

    const resolved = resolveEventDetails(confirmedConfig);
    expect(resolved.isDateConfirmed).toBe(true);
    expect(resolved.dateHeadline).toBe("Sábado 6 de febrero");
    expect(resolved.timeLabel).toBe("17:00 hs");
    expect(resolved.isLocationConfirmed).toBe(true);
    expect(resolved.locationHeadline).toBe("Jardín Los Olivos");
    expect(resolved.addressLabel).toBe("Av. Libertador 1234");
    expect(resolved.mapUrl).toBe("https://maps.google.com/?q=Jardin+Los+Olivos");
  });
});
