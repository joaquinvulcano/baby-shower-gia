import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AnonymousGiftRegistry } from "@/components/AnonymousGiftRegistry";
import type { GiftRegistryItem } from "@/config/gifts";

describe("AnonymousGiftRegistry (/regalos screen)", () => {
  const sampleItems: GiftRegistryItem[] = [
    {
      id: "manta-algodon",
      category: "Descanso y textiles",
      title: "Mantita de algodón o muselina",
      note: "Tonos crema o rosita viejo",
      claimed: false,
    },
    {
      id: "toallon-capucha",
      category: "Baño y cuidados",
      title: "Toallón con capucha",
      claimed: true,
    },
  ];

  it("renders items grouped with anonymous notice and crosses out claimed gifts", () => {
    const mockToggle = vi.fn().mockResolvedValue({ ok: true, mode: "sheets" });

    render(
      <AnonymousGiftRegistry
        babyName="Gia"
        parents="Julieta & Joaquín"
        subtitle="Lista orientativa y 100% anónima"
        initialItems={sampleItems}
        mode="sheets"
        onToggleGift={mockToggle}
      />
    );

    expect(
      screen.getByText(/Lista de regalos sugeridos/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mantita de algodón o muselina")
    ).not.toHaveClass("line-through");
    expect(screen.getByText("Toallón con capucha")).toHaveClass("line-through");
  });

  it("crosses out an available gift anonymously on click and allows immediate undo", async () => {
    const user = userEvent.setup();
    const mockToggle = vi.fn().mockResolvedValue({ ok: true, mode: "sheets" });

    render(
      <AnonymousGiftRegistry
        babyName="Gia"
        parents="Julieta & Joaquín"
        subtitle="Lista orientativa y 100% anónima"
        initialItems={sampleItems}
        mode="sheets"
        onToggleGift={mockToggle}
      />
    );

    const claimButton = screen.getByRole("button", {
      name: /Ya lo compré \/ lo regalo yo: Mantita de algodón o muselina/i,
    });

    await user.click(claimButton);

    expect(mockToggle).toHaveBeenCalledWith("manta-algodon", true);
    expect(
      await screen.findByText("Mantita de algodón o muselina")
    ).toHaveClass("line-through");

    const undoButton = screen.getByRole("button", {
      name: /Desmarcar Mantita de algodón o muselina/i,
    });
    await user.click(undoButton);
    expect(mockToggle).toHaveBeenCalledWith("manta-algodon", false);
  });
});
