import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InvitationExperience } from "@/components/InvitationExperience";
import { eventConfig, type EventConfig } from "@/config/event";
import type { RsvpActionState } from "@/app/actions/rsvp";

describe("InvitationExperience UI", () => {
  const mockSubmitAction = vi.fn(
    async (_prev: RsvpActionState, formData: FormData): Promise<RsvpActionState> => ({
      status: "success",
      mode: "sheets",
      guestFirstName: String(formData.get("fullName") ?? "").split(" ")[0],
      hasMessageForGia: Boolean(formData.get("messageForGia")),
      attendance: "yes",
    })
  );

  it("renders Gia, Julieta & Joaquín, tentative February date, and pending venue without gift card by default", () => {
    render(
      <InvitationExperience
        config={eventConfig}
        submitAction={mockSubmitAction}
      />
    );

    expect(
      screen.getAllByText(/Julieta & Joaquín/i).length
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { level: 1, name: /Gia/i })
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Primera semana de febrero/i).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/Lugar por confirmar/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Si querés hacerle un mimo a Gia/i)
    ).not.toBeInTheDocument();
  });

  it("displays confirmed date, venue, map link, and gift card when enabled in config", () => {
    const updatedConfig: EventConfig = {
      ...eventConfig,
      schedule: {
        ...eventConfig.schedule,
        exactDate: "Domingo 7 de febrero",
        exactTime: "16:30 hs",
      },
      location: {
        ...eventConfig.location,
        venueName: "Casa Botánica",
        address: "Gorriti 4800, Palermo",
        mapUrl: "https://maps.google.com/?q=Gorriti+4800",
      },
      gifts: {
        ...eventConfig.gifts,
        enabled: true,
        alias: "gia.bebe.mp",
      },
    };

    render(
      <InvitationExperience
        config={updatedConfig}
        submitAction={mockSubmitAction}
      />
    );

    expect(screen.getByText("Domingo 7 de febrero")).toBeInTheDocument();
    expect(screen.getByText(/16:30 hs/i)).toBeInTheDocument();
    expect(screen.getByText("Casa Botánica")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Ver ubicación en el mapa/i })
    ).toHaveAttribute("href", "https://maps.google.com/?q=Gorriti+4800");
    expect(
      screen.getByText(/Si querés hacerle un mimo a Gia/i)
    ).toBeInTheDocument();
    expect(screen.getByText("gia.bebe.mp")).toBeInTheDocument();
  });

  it("allows a guest to adjust companion count, leave a note for Gia, and submit RSVP", async () => {
    const user = userEvent.setup();

    render(
      <InvitationExperience
        config={eventConfig}
        submitAction={mockSubmitAction}
      />
    );

    await user.type(
      screen.getByLabelText(/Tu nombre y apellido/i),
      "Sofía Pereyra"
    );
    await user.click(
      screen.getByRole("button", { name: /Sumar acompañante/i })
    );
    await user.type(
      screen.getByLabelText(/Tu WhatsApp/i),
      "11 6789 4321"
    );
    await user.type(
      screen.getByLabelText(/Unas palabras para Gia/i),
      "Te esperamos con todo el amor del mundo, chiquita."
    );

    await user.click(
      screen.getByRole("button", { name: /Guardar mi confirmación/i })
    );

    expect(mockSubmitAction).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Gracias, Sofía/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Guardamos también tus palabras para Gia/i)
    ).toBeInTheDocument();
  });
});
