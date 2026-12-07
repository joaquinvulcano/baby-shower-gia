import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InvitationExperience } from "@/components/InvitationExperience";
import { eventConfig, type EventConfig } from "@/config/event";
import type { RsvpActionState } from "@/lib/rsvp";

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

  it("renders Domingo 7 de febrero, staged Google Maps quick-access box, and link to /regalos", () => {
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
    expect(screen.getByText("Domingo 7 de febrero")).toBeInTheDocument();
    expect(screen.getAllByText(/Google Maps/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Lugar por confirmar/i)).toBeInTheDocument();

    const giftsLink = screen.getByRole("link", {
      name: /Ver ideas de regalos/i,
    });
    expect(giftsLink).toHaveAttribute("href", "/regalos");
    expect(
      screen.getByText(/Lista de regalos sugeridos/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no es para nada obligatorio/i)
    ).toBeInTheDocument();
  });

  it("enables direct Google Maps link once venue and mapUrl are added to config", () => {
    const updatedConfig: EventConfig = {
      ...eventConfig,
      schedule: {
        ...eventConfig.schedule,
        exactTime: "16:30 hs",
      },
      location: {
        ...eventConfig.location,
        venueName: "Casa Botánica",
        address: "Gorriti 4800, Palermo",
        mapUrl: "https://maps.google.com/?q=Gorriti+4800",
      },
    };

    render(
      <InvitationExperience
        config={updatedConfig}
        submitAction={mockSubmitAction}
      />
    );

    expect(screen.getByText(/16:30 hs/i)).toBeInTheDocument();
    expect(screen.getByText("Casa Botánica")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Abrir en Maps/i })
    ).toHaveAttribute("href", "https://maps.google.com/?q=Gorriti+4800");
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
    const whatsappInput = screen.getByLabelText(/^Tu WhatsApp$/i);
    expect(whatsappInput).toHaveClass("h-12");
    await user.type(whatsappInput, "11 6789 4321");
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
