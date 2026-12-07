"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GiftRegistryItem } from "@/config/gifts";
import type { AdjustGiftOutcome } from "@/lib/gifts";
import {
  BotanicalSprig,
  HairlineDivider,
  WaxSealMonogram,
} from "@/components/BotanicalOrnament";

interface UndoWindowEntry {
  count: number;
  remainingMs: number;
}

interface AnonymousGiftRegistryProps {
  babyName: string;
  parents: string;
  subtitle: string;
  alias?: string;
  aliasHolder?: string;
  initialItems?: GiftRegistryItem[];
  initialMode?: "d1" | "preview";
  undoWindowMs?: number;
  tickIntervalMs?: number;
  onAdjustGift?: (
    giftId: string,
    delta: 1 | -1
  ) => Promise<AdjustGiftOutcome>;
}

async function defaultAdjustGiftViaApi(
  giftId: string,
  delta: 1 | -1
): Promise<AdjustGiftOutcome> {
  const response = await fetch("/api/gifts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ giftId, delta }),
  });

  const data = (await response.json()) as AdjustGiftOutcome;
  return data;
}

export function AnonymousGiftRegistry({
  babyName,
  parents,
  subtitle,
  alias,
  aliasHolder,
  initialItems,
  undoWindowMs = 30_000,
  tickIntervalMs = 1_000,
  onAdjustGift = defaultAdjustGiftViaApi,
}: AnonymousGiftRegistryProps) {
  const [items, setItems] = useState<GiftRegistryItem[]>(initialItems ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(!initialItems);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [undoByGiftId, setUndoByGiftId] = useState<
    Record<string, UndoWindowEntry>
  >({});

  const [reloadTick, setReloadTick] = useState(0);
  const hasActiveUndo = Object.keys(undoByGiftId).length > 0;

  function triggerReload() {
    setIsLoading(true);
    setLoadError(null);
    setReloadTick((n) => n + 1);
  }

  useEffect(() => {
    if (initialItems) return;

    let active = true;

    fetch("/api/gifts", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("HTTP error");
        return (await res.json()) as {
          ok?: boolean;
          mode?: "d1" | "preview";
          items?: GiftRegistryItem[];
        };
      })
      .then((data) => {
        if (!active) return;
        if (data.ok && Array.isArray(data.items)) {
          setItems(data.items);
          setLoadError(null);
        } else {
          throw new Error("Invalid payload");
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadError(
          "No pudimos cargar la lista en este momento. Tocá reintentar en unos segundos."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialItems, reloadTick]);

  useEffect(() => {
    if (!hasActiveUndo) return;

    const timer = setInterval(() => {
      setUndoByGiftId((prev) => {
        const next: Record<string, UndoWindowEntry> = {};
        for (const [id, entry] of Object.entries(prev)) {
          const nextRemaining = entry.remainingMs - tickIntervalMs;
          if (nextRemaining > 0 && entry.count > 0) {
            next[id] = { ...entry, remainingMs: nextRemaining };
          }
        }
        return next;
      });
    }, tickIntervalMs);

    return () => {
      clearInterval(timer);
    };
  }, [hasActiveUndo, tickIntervalMs]);

  const categories = Array.from(new Set(items.map((item) => item.category)));
  const availableIdeasCount = items.filter((item) => !item.claimed).length;

  async function handleAdjust(giftId: string, delta: 1 | -1) {
    setErrorMsg(null);
    setBusyId(giftId);

    const previousItems = items;
    setItems((curr) =>
      curr.map((item) => {
        if (item.id !== giftId) return item;
        const nextCount = Math.max(
          0,
          Math.min(item.maxQuantity, item.claimedCount + delta)
        );
        return {
          ...item,
          claimedCount: nextCount,
          claimed: nextCount >= item.maxQuantity,
        };
      })
    );

    try {
      const outcome = await onAdjustGift(giftId, delta);
      if (!outcome.ok) {
        setItems(previousItems);
        setErrorMsg(outcome.error);
        if (!initialItems) {
          setReloadTick((n) => n + 1);
        }
      } else {
        if (typeof outcome.claimedCount === "number") {
          setItems((curr) =>
            curr.map((item) => {
              if (item.id !== giftId) return item;
              const nextMax = outcome.maxQuantity ?? item.maxQuantity;
              const nextCount = outcome.claimedCount ?? item.claimedCount;
              return {
                ...item,
                maxQuantity: nextMax,
                claimedCount: nextCount,
                claimed: nextCount >= nextMax,
              };
            })
          );
        }

        setUndoByGiftId((prev) => {
          const existing = prev[giftId];
          if (delta === 1) {
            const activeCount =
              existing && existing.remainingMs > 0 ? existing.count : 0;
            return {
              ...prev,
              [giftId]: {
                count: activeCount + 1,
                remainingMs: undoWindowMs,
              },
            };
          }

          if (!existing) return prev;
          const nextCount = existing.count - 1;
          if (nextCount <= 0 || existing.remainingMs <= 0) {
            const rest = { ...prev };
            delete rest[giftId];
            return rest;
          }
          return {
            ...prev,
            [giftId]: { ...existing, count: nextCount },
          };
        });
      }
    } catch {
      setItems(previousItems);
      setErrorMsg("Error de conexión al guardar. Intentá otra vez.");
    } finally {
      setBusyId(null);
    }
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
              {isLoading
                ? "Consultando lista actualizada..."
                : `${availableIdeasCount} ${
                    availableIdeasCount === 1
                      ? "opción disponible para elegir"
                      : "opciones disponibles para elegir"
                  }`}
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

        {isLoading ? (
          <div className="mt-8 rounded-3xl border border-subtle bg-surface/90 p-12 text-center">
            <p className="font-serif text-2xl italic text-ink-muted">
              Cargando las ideas para {babyName}...
            </p>
          </div>
        ) : loadError ? (
          <div className="mt-8 rounded-3xl border border-subtle bg-surface/90 p-10 text-center">
            <p className="text-sm text-ink-muted">{loadError}</p>
            <button
              type="button"
              onClick={triggerReload}
              className="mt-4 cursor-pointer rounded-full border border-accent bg-primary px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-ink hover:bg-primary-strong"
            >
              Reintentar
            </button>
          </div>
        ) : (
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
                      const isRowBusy = busyId === item.id;
                      const isMultiSlot = item.maxQuantity > 1;
                      const remaining = Math.max(
                        0,
                        item.maxQuantity - item.claimedCount
                      );
                      const undoEntry = undoByGiftId[item.id];
                      const remainingUndoSec =
                        undoEntry &&
                        undoEntry.count > 0 &&
                        undoEntry.remainingMs > 0
                          ? Math.max(1, Math.ceil(undoEntry.remainingMs / 1000))
                          : 0;
                      const canUndo = remainingUndoSec > 0;

                      return (
                        <li
                          key={item.id}
                          className="flex flex-col justify-between gap-4 py-4 first:pt-2 last:pb-1 sm:flex-row sm:items-center"
                        >
                          <div className="pr-2">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <p
                                className={`text-base font-medium transition-colors ${
                                  item.claimed
                                    ? "line-through text-ink-muted/65"
                                    : "text-ink"
                                }`}
                              >
                                {item.title}
                              </p>

                              {isMultiSlot && !item.claimed ? (
                                <span className="rounded-full border border-accent/40 bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                                  {remaining === 1
                                    ? `Queda 1 de ${item.maxQuantity}`
                                    : `Quedan ${remaining} de ${item.maxQuantity}`}
                                </span>
                              ) : null}
                            </div>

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

                          <div className="flex shrink-0 flex-wrap items-center gap-3">
                            {isMultiSlot ? (
                              <>
                                {item.claimed ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-primary/55 px-3.5 py-1.5 text-xs font-medium text-ink-muted">
                                    ✓ Completado ({item.claimedCount}/
                                    {item.maxQuantity})
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    aria-label={`Sumar 1 para ${item.title}`}
                                    onClick={() => void handleAdjust(item.id, 1)}
                                    className="cursor-pointer rounded-full border border-accent/65 bg-primary px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink transition-all hover:bg-primary-strong disabled:opacity-50"
                                  >
                                    {isRowBusy
                                      ? "Guardando..."
                                      : "Sumar 1 (regalo yo)"}
                                  </button>
                                )}

                                {canUndo && item.claimedCount > 0 ? (
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    aria-label={`Restar 1 de ${item.title}`}
                                    onClick={() =>
                                      void handleAdjust(item.id, -1)
                                    }
                                    className="cursor-pointer text-xs text-ink-muted underline underline-offset-4 transition-colors hover:text-ink disabled:opacity-50"
                                  >
                                    Deshacer ({remainingUndoSec}s)
                                  </button>
                                ) : null}
                              </>
                            ) : item.claimed ? (
                              <>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-primary/55 px-3.5 py-1.5 text-xs font-medium text-ink-muted">
                                  ✓ Ya elegido
                                </span>
                                {canUndo ? (
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    aria-label={`Desmarcar ${item.title}`}
                                    onClick={() =>
                                      void handleAdjust(item.id, -1)
                                    }
                                    className="cursor-pointer text-xs text-ink-muted underline underline-offset-4 transition-colors hover:text-ink disabled:opacity-50"
                                  >
                                    Deshacer ({remainingUndoSec}s)
                                  </button>
                                ) : null}
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={isRowBusy}
                                aria-label={`Ya lo compré / lo regalo yo: ${item.title}`}
                                onClick={() => void handleAdjust(item.id, 1)}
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
        )}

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
