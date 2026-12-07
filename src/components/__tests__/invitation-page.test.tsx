import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InvitationExperience } from "@/components/InvitationExperience";
import { eventConfig, type EventConfig } from "@/config/event";
import type { RsvpActionState } from "@/lib/rsvp";

describe("InvitationExperience UI", () => {
  const mockSubmitAction = vi.fn(
    async (
      _prev: RsvpActionState,
      formData: FormData,
    ): Promise<RsvpActionState> => ({
      status: "success",
      mode: "sheets",
      guestFirstName: String(formData.get("fullName") ?? "").split(" ")[0],
      hasMessageForGia: Boolean(formData.get("messageForGia")),
      attendance: "yes",
    }),
  );

  it("renders Domingo 7 de febrero, Jan 24 RSVP deadline, staged Google Maps box, and Gia's ultrasound polaroids", () => {
    render(
      <InvitationExperience
        config={eventConfig}
        submitAction={mockSubmitAction}
      />,
    );

    expect(screen.getAllByText(/Julieta & Joaquín/i).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { level: 1, name: /Gia/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Domingo 7 de febrero")).toBeInTheDocument();
    expect(screen.getAllByText(/24 de enero/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Google Maps/i).length).toBeGreaterThan(0);
    expect(
      screen.queryByText(/Saber cuántos vamos a ser/i),
    ).not.toBeInTheDocument();
    const galleryImages = screen.getAllByRole("img", { name: /Postal de Gia/i });
    expect(galleryImages).toHaveLength(2);
    expect(galleryImages[0]).toHaveAttribute("src", "/galeria/gia-5d.jpg");
    expect(galleryImages[1]).toHaveAttribute(
      "src",
      "/galeria/gia-perfilv2-2d.jpg",
    );
  });

  it("hides gallery section cleanly when gallery items list is empty", () => {
    render(
      <InvitationExperience
        config={{
          ...eventConfig,
          gallery: { ...eventConfig.gallery, items: [] },
        }}
        submitAction={mockSubmitAction}
      />,
    );

    expect(
      screen.queryByLabelText(/Pequeños adelantos de Gia/i),
    ).not.toBeInTheDocument();
  });

  it("renders ultrasound photos and bump kicking video when gallery items are configured", () => {
    const withGalleryConfig: EventConfig = {
      ...eventConfig,
      gallery: {
        ...eventConfig.gallery,
        enabled: true,
        items: [
          {
            id: "eco-1",
            type: "image",
            src: "/galeria/eco-gia.jpg",
            caption: "Saludando en la eco",
          },
          {
            id: "panza-video",
            type: "video",
            src: "/galeria/pataditas.mp4",
            caption: "Las pataditas de Gia a la noche",
          },
        ],
      },
    };

    const { container } = render(
      <InvitationExperience
        config={withGalleryConfig}
        submitAction={mockSubmitAction}
      />,
    );

    expect(screen.getByText("Saludando en la eco")).toBeInTheDocument();
    expect(
      screen.getByText("Las pataditas de Gia a la noche"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Saludando en la eco/i }),
    ).toHaveAttribute("src", "/galeria/eco-gia.jpg");
    const videoEl = container.querySelector("video");
    expect(videoEl).not.toBeNull();
    expect(videoEl?.getAttribute("src")).toBe("/galeria/pataditas.mp4");
  });

  it("allows a guest to adjust companion count, leave a note for Gia, and submit RSVP", async () => {
    const user = userEvent.setup();

    render(
      <InvitationExperience
        config={eventConfig}
        submitAction={mockSubmitAction}
      />,
    );

    await user.type(
      screen.getByLabelText(/Tu nombre y apellido/i),
      "Sofía Pereyra",
    );
    await user.click(
      screen.getByRole("button", { name: /Sumar acompañante/i }),
    );
    const whatsappInput = screen.getByLabelText(/^Tu WhatsApp$/i);
    expect(whatsappInput).toHaveClass("h-12");
    await user.type(whatsappInput, "11 6789 4321");
    await user.type(
      screen.getByLabelText(/Unas palabras para Gia/i),
      "Te esperamos con todo el amor del mundo, chiquita.",
    );

    await user.click(
      screen.getByRole("button", { name: /Guardar mi confirmación/i }),
    );

    expect(mockSubmitAction).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Gracias, Sofía/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Guardamos también tus palabras para Gia/i),
    ).toBeInTheDocument();
  });
});
