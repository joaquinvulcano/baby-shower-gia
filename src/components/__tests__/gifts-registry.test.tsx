import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AnonymousGiftRegistry } from "@/components/AnonymousGiftRegistry";
import type { GiftRegistryItem } from "@/config/gifts";

describe("AnonymousGiftRegistry (/regalos screen with multi-slot quotas)", () => {
  const sampleItems: GiftRegistryItem[] = [
    {
      id: "manta-algodon",
      category: "Descanso y textiles",
      title: "Mantita de algodón o muselina",
      note: "Tonos crema o rosita viejo",
      maxQuantity: 1,
      claimedCount: 0,
      claimed: false,
    },
    {
      id: "toallon-capucha",
      category: "Baño y cuidados",
      title: "Toallón con capucha",
      maxQuantity: 1,
      claimedCount: 1,
      claimed: true,
    },
    {
      id: "panales-m",
      category: "Siempre vienen bien",
      title: "Pañales talle P o M",
      note: "Pueden sumarse varias personas",
      maxQuantity: 5,
      claimedCount: 4,
      claimed: false,
    },
  ];

  it("renders suggested gifts badge, available quota counter, and crosses out completed items", () => {
    const mockAdjust = vi.fn().mockResolvedValue({ ok: true, mode: "sheets" });

    render(
      <AnonymousGiftRegistry
        babyName="Gia"
        parents="Julieta & Joaquín"
        subtitle="Lista de regalos sugeridos"
        initialItems={sampleItems}
        initialMode="sheets"
        onAdjustGift={mockAdjust}
      />
    );

    expect(
      screen.getAllByText(/Lista de regalos sugeridos/i).length
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("Mantita de algodón o muselina")
    ).not.toHaveClass("line-through");
    expect(screen.getByText("Toallón con capucha")).toHaveClass("line-through");
    expect(screen.getByText(/Queda 1 de 5/i)).toBeInTheDocument();
  });

  it("increments multi-slot items until reaching maxQuantity and then crosses them out", async () => {
    const user = userEvent.setup();
    const mockAdjust = vi
      .fn()
      .mockResolvedValue({ ok: true, mode: "sheets", claimedCount: 5, maxQuantity: 5 });

    render(
      <AnonymousGiftRegistry
        babyName="Gia"
        parents="Julieta & Joaquín"
        subtitle="Lista de regalos sugeridos"
        initialItems={sampleItems}
        initialMode="sheets"
        onAdjustGift={mockAdjust}
      />
    );

    const claimDiaperBtn = screen.getByRole("button", {
      name: /Sumar 1 para Pañales talle P o M/i,
    });

    await user.click(claimDiaperBtn);

    expect(mockAdjust).toHaveBeenCalledWith("panales-m", 1);
    expect(await screen.findByText("Pañales talle P o M")).toHaveClass(
      "line-through"
    );
    expect(screen.getByText(/Completado \(5\/5\)/i)).toBeInTheDocument();

    const undoDiaperBtn = screen.getByRole("button", {
      name: /Restar 1 de Pañales talle P o M/i,
    });
    mockAdjust.mockResolvedValueOnce({
      ok: true,
      mode: "sheets",
      claimedCount: 4,
      maxQuantity: 5,
    });
    await user.click(undoDiaperBtn);
    expect(mockAdjust).toHaveBeenCalledWith("panales-m", -1);
  });
});
