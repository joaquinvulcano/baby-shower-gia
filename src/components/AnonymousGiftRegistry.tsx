"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { GiftRegistryItem } from "@/config/gifts";
import type { ToggleGiftOutcome } from "@/lib/gifts";
import {
  BotanicalSprig,
  HairlineDivider,
  WaxSealMonogram,
} from "@/components/BotanicalOrnament";

interface AnonymousGiftRegistryProps {
  babyName: string;
  parents: string;
  subtitle: string;
  alias?: string;
  aliasHolder?: string;
  initialItems: GiftRegistryItem[];
  mode: "sheets" | "preview";
  onToggleGift: (giftId: string, claimed: boolean) => Promise<ToggleGiftOutcome>;
}

export function AnonymousGiftRegistry({
  babyName,
  parents,
  subtitle,
  alias,
  aliasHolder,
  initialItems,
  mode,
  onToggleGift,
}: AnonymousGiftRegistryProps) {
  const [items, setItems] = useState<GiftRegistryItem[]>(initialItems);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [isPending, startTransition] = useTransition();

  const categories = Array.from(new Set(items.map((item) => item.category)));
  const availableCount = items.filter((item) => !item.claimed).length;

  function handleToggle(giftId: string, nextClaimed: boolean) {
    setErrorMsg(null);
    setActiveId(giftId);

    const previousItems = items;
    setItems((curr) =>
      curr.map((item) =>
        item.id === giftId ? { ...item, claimed: nextClaimed } : item
      )
    );

    startTransition(async () => {
      const outcome = await onToggleGift(giftId, nextClaimed);
      setActiveId(null);

      if (!outcome.ok) {
        setItems(previousItems);
        setErrorMsg(outcome.error);
      }
    });
  }

  async function handleCopyAlias() {
    if (!alias) return;
    try {
      await navigator.clipboard.writeText(alias);
      setCopiedAlias(true);
      setTimeout(() => setCopiedAlias(false), 2400);
    } catch {
      setCopiedAlias(false);
    }
  }

  return (
    <main className="relative flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        {/* Back link */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-subtle bg-surface/85 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-ink-muted transition-colors hover:border-accent hover:text-ink"
          >
            <span aria-hidden="true">←</span>
            Volver a la invitación
          </Link>
        </div>

        {/* Header sheet */}
        <section className="letterpress-frame animate-reveal relative rounded-[1.85rem] bg-surface px-6 py-10 text-center sm:px-12 sm:py-12">
          <div className="flex flex-col items-center">
            <WaxSealMonogram letter={babyName.charAt(0)} />

            <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-accent/45 bg-primary/70 px-4 py-1 text-xs font-medium uppercase tracking-[0.16em] text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-ink" />
              Lista de regalos sugeridos
            </span>

            <h1 className="mt-4 font-serif text-4xl font-medium text-ink sm:text-6xl">
              Ideas para {babyName}
            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              {subtitle}
            </p>

            {alias ? (
              <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-accent/40 bg-primary/40 px-5 py-3">
                <div className="text-left">
                  <span className="block text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                    Alias {aliasHolder ? `· ${aliasHolder}` : ""}
                  </span>
                  <span className="font-serif text-xl font-semibold text-ink">
                    {alias}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAlias}
                  className="cursor-pointer rounded-full border border-accent/60 bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-primary"
                >
                  {copiedAlias ? "Copiado" : "Copiar alias"}
                </button>
              </div>
            ) : null}

            <HairlineDivider />

            <p className="text-xs uppercase tracking-[0.2em] text-ink-muted">
              {availableCount}{" "}
              {availableCount === 1
                ? "idea disponible para elegir"
                : "ideas disponibles para elegir"}
            </p>
          </div>
        </section>

        {errorMsg ? (
          <p
            role="alert"
            className="mt-5 rounded-2xl border border-accent bg-primary/80 px-5 py-3 text-center text-sm font-medium text-ink"
          >
            {errorMsg}
          </p>
        ) : null}

        {/* Grouped anonymous checklist */}
        <div className="animate-reveal-delayed mt-8 space-y-8">
          {categories.map((category) => {
            const categoryItems = items.filter(
              (item) => item.category === category
            );

            return (
              <section
                key={category}
                aria-label={category}
                className="rounded-3xl border border-subtle bg-surface/95 p-6 shadow-[0_18px_40px_-30px_rgba(67,52,43,0.18)] sm:p-8"
              >
                <h2 className="font-serif text-2xl italic font-medium text-ink sm:text-3xl">
                  {category}
                </h2>

                <ul className="mt-4 divide-y divide-subtle">
                  {categoryItems.map((item) => {
                    const isRowBusy = isPending && activeId === item.id;

                    return (
                      <li
                        key={item.id}
                        className="flex flex-col justify-between gap-4 py-4 first:pt-2 last:pb-1 sm:flex-row sm:items-center"
                      >
                        <div className="pr-2">
                          <p
                            className={`text-base font-medium transition-colors ${
                              item.claimed
                                ? "line-through text-ink-muted/65"
                                : "text-ink"
                            }`}
                          >
                            {item.title}
                          </p>
                          {item.note ? (
                            <p
                              className={`mt-0.5 text-xs ${
                                item.claimed
                                  ? "text-ink-muted/50"
                                  : "text-ink-muted"
                              }`}
                            >
                              {item.note}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          {item.claimed ? (
                            <>
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-primary/55 px-3.5 py-1.5 text-xs font-medium text-ink-muted">
                                ✓ Ya elegido
                              </span>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                aria-label={`Desmarcar ${item.title}`}
                                onClick={() => handleToggle(item.id, false)}
                                className="cursor-pointer text-xs text-ink-muted underline underline-offset-4 transition-colors hover:text-ink disabled:opacity-50"
                              >
                                Desmarcar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isRowBusy}
                              aria-label={`Ya lo compré / lo regalo yo: ${item.title}`}
                              onClick={() => handleToggle(item.id, true)}
                              className="cursor-pointer rounded-full border border-accent/65 bg-primary px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink transition-all hover:bg-primary-strong disabled:opacity-50"
                            >
                              {isRowBusy
                                ? "Marcando..."
                                : "Lo regalo yo (tachar)"}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>

        {mode === "preview" ? (
          <p className="mt-6 text-center text-xs text-ink-muted">
            Modo vista previa local activo · Al conectar Google Sheets los
            regalos tachados se sincronizan en vivo para todos los invitados de
            forma anónima.
          </p>
        ) : null}

        <footer className="mt-14 pb-8 text-center">
          <BotanicalSprig className="mx-auto h-7 w-24 text-accent/80" />
          <p className="mt-2 font-serif text-xl italic text-ink">
            Gracias por tanto cariño · {parents} &amp; {babyName}
          </p>
        </footer>
      </div>
    </main>
  );
}
