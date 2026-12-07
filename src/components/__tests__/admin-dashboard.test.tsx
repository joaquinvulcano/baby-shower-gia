import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdminDashboard } from "@/components/AdminDashboard";

describe("AdminDashboard (/admin panel)", () => {
  it("authenticates with admin PIN and displays RSVP summary and gift management", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        summary: {
          totalResponses: 1,
          confirmedPeopleCount: 3,
          tentativePeopleCount: 0,
        },
        rsvps: [
          {
            id: "r1",
            fullName: "Valentina Díaz",
            attendance: "yes",
            guestsCount: 3,
            whatsapp: "11 9988 7766",
            dietaryNotes: "Celíaca",
            messageForGia: "Te amamos Gia",
            createdAt: "2026-12-07 16:00:00",
          },
        ],
        gifts: [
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
    vi.stubGlobal("fetch", fetchMock);

    render(<AdminDashboard />);

    await user.type(screen.getByLabelText(/Clave de acceso/i), "0702");
    await user.click(screen.getByRole("button", { name: /Entrar al panel/i }));

    expect(await screen.findByText("Valentina Díaz")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Regalos \(1\)/i })
    );
    expect(screen.getByText("Pañales talle P o M")).toBeInTheDocument();
  });
});
