import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

  it("renders suggested gifts badge, hides undo on previously claimed items, and crosses out completed items", () => {
    const mockAdjust = vi.fn().mockResolvedValue({ ok: true, mode: "d1" });

    render(
      <AnonymousGiftRegistry
        babyName="Gia"
        parents="Julieta & Joaquín"
        subtitle="Lista de regalos sugeridos"
        initialItems={sampleItems}
        initialMode="d1"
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

    expect(
      screen.queryByRole("button", { name: /Desmarcar Toallón con capucha/i })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Restar 1 de Pañales talle P o M/i })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /Deshacer/i })).toBeNull();
  });

  it("shows undo with countdown only on the item just marked and removes it after undoing", async () => {
    const user = userEvent.setup();
    const mockAdjust = vi
      .fn()
      .mockResolvedValue({ ok: true, mode: "d1", claimedCount: 5, maxQuantity: 5 });

    render(
      <AnonymousGiftRegistry
        babyName="Gia"
        parents="Julieta & Joaquín"
        subtitle="Lista de regalos sugeridos"
        initialItems={sampleItems}
        initialMode="d1"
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
    expect(undoDiaperBtn).toHaveTextContent(/Deshacer \(\d+s\)/);
    expect(
      screen.queryByRole("button", { name: /Desmarcar Toallón con capucha/i })
    ).toBeNull();

    mockAdjust.mockResolvedValueOnce({
      ok: true,
      mode: "d1",
      claimedCount: 4,
      maxQuantity: 5,
    });
    await user.click(undoDiaperBtn);
    expect(mockAdjust).toHaveBeenCalledWith("panales-m", -1);

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Restar 1 de Pañales talle P o M/i })
      ).toBeNull();
    });
  });

  it("automatically hides the undo button after the 30s window expires while keeping the gift marked", async () => {
    const user = userEvent.setup();
    const mockAdjust = vi
      .fn()
      .mockResolvedValue({ ok: true, mode: "d1", claimedCount: 1, maxQuantity: 1 });

    render(
      <AnonymousGiftRegistry
        babyName="Gia"
        parents="Julieta & Joaquín"
        subtitle="Lista de regalos sugeridos"
        initialItems={sampleItems}
        initialMode="d1"
        undoWindowMs={150}
        tickIntervalMs={40}
        onAdjustGift={mockAdjust}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: /Ya lo compré \/ lo regalo yo: Mantita de algodón o muselina/i,
      })
    );

    const undoBtn = await screen.findByRole("button", {
      name: /Desmarcar Mantita de algodón o muselina/i,
    });
    expect(undoBtn).toBeInTheDocument();

    await waitFor(
      () => {
        expect(
          screen.queryByRole("button", {
            name: /Desmarcar Mantita de algodón o muselina/i,
          })
        ).toBeNull();
      },
      { timeout: 1000 }
    );

    expect(screen.getByText("Mantita de algodón o muselina")).toHaveClass(
      "line-through"
    );
    expect(screen.getAllByText(/✓ Ya elegido/i).length).toBeGreaterThan(0);
  });
});
