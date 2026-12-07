"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { GiftRegistryItem } from "@/config/gifts";
import { WaxSealMonogram } from "@/components/BotanicalOrnament";

interface AdminRsvpRecord {
  id: string;
  fullName: string;
  attendance: "yes" | "tentative";
  guestsCount: number;
  whatsapp: string;
  dietaryNotes: string;
  messageForGia: string;
  createdAt: string;
}

interface AdminSummary {
  totalResponses: number;
  confirmedPeopleCount: number;
  tentativePeopleCount: number;
}

export function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<"rsvps" | "gifts">("rsvps");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<AdminSummary>({
    totalResponses: 0,
    confirmedPeopleCount: 0,
    tentativePeopleCount: 0,
  });
  const [rsvps, setRsvps] = useState<AdminRsvpRecord[]>([]);
  const [gifts, setGifts] = useState<GiftRegistryItem[]>([]);

  // New gift form state
  const [newCategory, setNewCategory] = useState("Descanso y textiles");
  const [newTitle, setNewTitle] = useState("");
  const [newNote, setNewNote] = useState("");
  const [newMaxQty, setNewMaxQty] = useState(1);

  // Inline gift editing
  const [editingGiftId, setEditingGiftId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    category: string;
    title: string;
    note: string;
    maxQuantity: number;
    claimedCount: number;
  } | null>(null);

  async function fetchOverview(currentPin: string) {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin", {
        headers: { "X-Admin-Pin": currentPin },
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        summary?: AdminSummary;
        rsvps?: AdminRsvpRecord[];
        gifts?: GiftRegistryItem[];
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Clave incorrecta o error de conexión.");
        return false;
      }

      setSummary(
        data.summary ?? {
          totalResponses: 0,
          confirmedPeopleCount: 0,
          tentativePeopleCount: 0,
        }
      );
      setRsvps(data.rsvps ?? []);
      setGifts(data.gifts ?? []);
      setAuthenticated(true);
      return true;
    } catch {
      setErrorMsg("No se pudo conectar con el servidor.");
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!pin.trim()) return;
    await fetchOverview(pin.trim());
  }

  async function handleCreateGift(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Pin": pin.trim(),
        },
        body: JSON.stringify({
          category: newCategory.trim() || "Ideas",
          title: newTitle.trim(),
          note: newNote.trim(),
          maxQuantity: Math.max(1, Number(newMaxQty) || 1),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "No se pudo agregar el regalo.");
      } else {
        setNewTitle("");
        setNewNote("");
        setNewMaxQty(1);
        await fetchOverview(pin.trim());
      }
    } catch {
      setErrorMsg("Error de red al agregar regalo.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSaveEditGift(giftId: string) {
    if (!editDraft || !editDraft.title.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Pin": pin.trim(),
        },
        body: JSON.stringify({
          id: giftId,
          ...editDraft,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "No se pudo guardar el cambio.");
      } else {
        setEditingGiftId(null);
        setEditDraft(null);
        await fetchOverview(pin.trim());
      }
    } catch {
      setErrorMsg("Error de red al editar regalo.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteResource(resource: "gifts" | "rsvps", id: string) {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/admin?resource=${resource}&id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: { "X-Admin-Pin": pin.trim() },
        }
      );
      if (res.ok) {
        await fetchOverview(pin.trim());
      } else {
        setErrorMsg("No se pudo eliminar.");
      }
    } catch {
      setErrorMsg("Error de red al eliminar.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Nombre",
      "Respuesta",
      "Personas",
      "WhatsApp",
      "Restricciones alimentarias",
      "Mensaje para Gia",
      "Fecha",
    ];
    const rows = rsvps.map((r) => [
      r.fullName,
      r.attendance === "yes" ? "Confirmado" : "Por confirmar",
      String(r.guestsCount),
      r.whatsapp,
      r.dietaryNotes || "-",
      r.messageForGia || "-",
      r.createdAt,
    ]);

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const csvBody = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvBody], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "invitados-baby-shower-gia.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!authenticated) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-14">
        <section className="letterpress-frame w-full max-w-md rounded-3xl bg-surface p-8 text-center sm:p-11">
          <div className="flex justify-center">
            <WaxSealMonogram letter="G" />
          </div>
          <p className="mt-5 text-xs font-medium uppercase tracking-[0.24em] text-ink-muted">
            Julieta &amp; Joaquín
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Panel de organización
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Ingresá tu clave para ver invitados confirmados y editar la lista de
            regalos en vivo.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4 text-left">
            <div>
              <label
                htmlFor="adminPin"
                className="block text-xs font-medium uppercase tracking-[0.16em] text-ink-muted"
              >
                Clave de acceso
              </label>
              <input
                id="adminPin"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                required
                className="mt-2 h-12 w-full rounded-2xl border border-subtle bg-canvas/70 px-4 text-center text-lg tracking-widest text-ink focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>

            {errorMsg ? (
              <p role="alert" className="text-center text-xs font-medium text-ink">
                {errorMsg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full cursor-pointer rounded-full bg-ink px-6 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-surface transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isLoading ? "Verificando..." : "Entrar al panel"}
            </button>
          </form>

          <Link
            href="/"
            className="mt-6 inline-block text-xs text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            ← Volver a la invitación
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
              Panel privado · Cloudflare D1
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink sm:text-4xl">
              Baby Shower de Gia
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchOverview(pin.trim())}
              disabled={isLoading}
              className="cursor-pointer rounded-full border border-subtle bg-surface px-4 py-2 text-xs font-medium uppercase tracking-[0.15em] text-ink hover:border-accent"
            >
              {isLoading ? "Actualizando..." : "Actualizar"}
            </button>
            <Link
              href="/regalos"
              className="rounded-full border border-subtle bg-surface px-4 py-2 text-xs font-medium uppercase tracking-[0.15em] text-ink-muted hover:text-ink"
            >
              Ver /regalos
            </Link>
            <Link
              href="/"
              className="rounded-full border border-subtle bg-surface px-4 py-2 text-xs font-medium uppercase tracking-[0.15em] text-ink-muted hover:text-ink"
            >
              Invitación
            </Link>
          </div>
        </div>

        {/* Summary Bento */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-accent/35 bg-primary p-6">
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-ink-muted">
              Personas confirmadas (&ldquo;Sí, voy&rdquo;)
            </span>
            <p className="mt-2 font-serif text-4xl font-semibold text-ink">
              {summary.confirmedPeopleCount}
            </p>
          </div>
          <div className="rounded-3xl border border-subtle bg-surface p-6">
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-ink-muted">
              Personas en duda
            </span>
            <p className="mt-2 font-serif text-4xl font-semibold text-ink">
              {summary.tentativePeopleCount}
            </p>
          </div>
          <div className="rounded-3xl border border-subtle bg-surface p-6">
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-ink-muted">
              Formularios recibidos
            </span>
            <p className="mt-2 font-serif text-4xl font-semibold text-ink">
              {summary.totalResponses}
            </p>
          </div>
        </section>

        {errorMsg ? (
          <p
            role="alert"
            className="mt-4 rounded-2xl border border-accent bg-primary/80 px-5 py-3 text-sm font-medium text-ink"
          >
            {errorMsg}
          </p>
        ) : null}

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("rsvps")}
              className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                activeTab === "rsvps"
                  ? "bg-ink text-surface"
                  : "border border-subtle bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              Invitados ({rsvps.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("gifts")}
              className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                activeTab === "gifts"
                  ? "bg-ink text-surface"
                  : "border border-subtle bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              Regalos ({gifts.length})
            </button>
          </div>

          {activeTab === "rsvps" && rsvps.length > 0 ? (
            <button
              type="button"
              onClick={handleExportCsv}
              className="cursor-pointer rounded-full border border-accent bg-primary/65 px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink hover:bg-primary"
            >
              Descargar Excel (CSV)
            </button>
          ) : null}
        </div>

        {/* Tab 1: RSVPs */}
        {activeTab === "rsvps" ? (
          <section className="mt-6 space-y-4">
            {rsvps.length === 0 ? (
              <div className="rounded-3xl border border-subtle bg-surface p-10 text-center text-sm text-ink-muted">
                Todavía no hay confirmaciones registradas.
              </div>
            ) : (
              rsvps.map((r) => {
                const digits = r.whatsapp.replace(/\D/g, "");
                const waHref = digits ? `https://wa.me/${digits}` : undefined;

                return (
                  <article
                    key={r.id}
                    className="rounded-3xl border border-subtle bg-surface p-6 shadow-[0_14px_32px_-24px_rgba(67,52,43,0.16)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="font-serif text-2xl font-medium text-ink">
                            {r.fullName}
                          </h2>
                          <span
                            className={`rounded-full px-3 py-0.5 text-xs font-medium ${
                              r.attendance === "yes"
                                ? "bg-primary text-ink"
                                : "bg-subtle/70 text-ink-muted"
                            }`}
                          >
                            {r.attendance === "yes"
                              ? "Sí, asiste"
                              : "En duda"}
                          </span>
                          <span className="rounded-full border border-subtle bg-canvas px-3 py-0.5 text-xs text-ink">
                            {r.guestsCount}{" "}
                            {r.guestsCount === 1 ? "persona" : "personas"}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted">
                          {waHref ? (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-ink underline underline-offset-2"
                            >
                              WhatsApp: {r.whatsapp}
                            </a>
                          ) : (
                            <span>WhatsApp: {r.whatsapp}</span>
                          )}
                          {r.dietaryNotes ? (
                            <span>Comida: {r.dietaryNotes}</span>
                          ) : null}
                          <span>Cargado: {r.createdAt}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleDeleteResource("rsvps", r.id)}
                        className="cursor-pointer text-xs text-ink-muted underline underline-offset-2 hover:text-ink"
                      >
                        Borrar
                      </button>
                    </div>

                    {r.messageForGia ? (
                      <blockquote className="mt-4 rounded-2xl border border-accent/30 bg-primary/35 px-4 py-3 font-serif text-base italic text-ink">
                        &ldquo;{r.messageForGia}&rdquo;
                      </blockquote>
                    ) : null}
                  </article>
                );
              })
            )}
          </section>
        ) : (
          /* Tab 2: Gifts CRUD */
          <section className="mt-6 space-y-6">
            <form
              onSubmit={handleCreateGift}
              className="rounded-3xl border border-accent/40 bg-primary/35 p-6"
            >
              <h2 className="font-serif text-2xl font-medium text-ink">
                Sumar nuevo regalo a la lista
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <label
                    htmlFor="newCategory"
                    className="block text-[11px] font-medium uppercase tracking-[0.15em] text-ink-muted"
                  >
                    Categoría
                  </label>
                  <input
                    id="newCategory"
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    required
                    className="mt-1 h-11 w-full rounded-xl border border-subtle bg-surface px-3 text-sm text-ink"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="newTitle"
                    className="block text-[11px] font-medium uppercase tracking-[0.15em] text-ink-muted"
                  >
                    Idea de regalo
                  </label>
                  <input
                    id="newTitle"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ej: Practicuna / Baberos"
                    required
                    className="mt-1 h-11 w-full rounded-xl border border-subtle bg-surface px-3 text-sm text-ink"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="newNote"
                    className="block text-[11px] font-medium uppercase tracking-[0.15em] text-ink-muted"
                  >
                    Detalle (opcional)
                  </label>
                  <input
                    id="newNote"
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Talle, color..."
                    className="mt-1 h-11 w-full rounded-xl border border-subtle bg-surface px-3 text-sm text-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="newMaxQty"
                    className="block text-[11px] font-medium uppercase tracking-[0.15em] text-ink-muted"
                  >
                    Cupo máx.
                  </label>
                  <input
                    id="newMaxQty"
                    type="number"
                    min={1}
                    max={50}
                    value={newMaxQty}
                    onChange={(e) => setNewMaxQty(Number(e.target.value) || 1)}
                    className="mt-1 h-11 w-full rounded-xl border border-subtle bg-surface px-3 text-sm text-ink"
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="cursor-pointer rounded-full bg-ink px-6 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-surface hover:opacity-90 disabled:opacity-50"
                >
                  Agregar regalo
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {gifts.map((g) => {
                const isEditing = editingGiftId === g.id && editDraft !== null;

                return (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-subtle bg-surface p-5"
                  >
                    {isEditing ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] uppercase text-ink-muted">
                            Categoría
                          </label>
                          <input
                            type="text"
                            value={editDraft.category}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                category: e.target.value,
                              })
                            }
                            className="mt-1 h-10 w-full rounded-xl border border-subtle bg-canvas px-3 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] uppercase text-ink-muted">
                            Regalo
                          </label>
                          <input
                            type="text"
                            value={editDraft.title}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                title: e.target.value,
                              })
                            }
                            className="mt-1 h-10 w-full rounded-xl border border-subtle bg-canvas px-3 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] uppercase text-ink-muted">
                            Detalle
                          </label>
                          <input
                            type="text"
                            value={editDraft.note}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                note: e.target.value,
                              })
                            }
                            className="mt-1 h-10 w-full rounded-xl border border-subtle bg-canvas px-3 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-1">
                          <label className="block text-[11px] uppercase text-ink-muted">
                            Elegidos
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={editDraft.claimedCount}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                claimedCount: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="mt-1 h-10 w-full rounded-xl border border-subtle bg-canvas px-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-1">
                          <label className="block text-[11px] uppercase text-ink-muted">
                            Cupo
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={editDraft.maxQuantity}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                maxQuantity: Math.max(
                                  1,
                                  Number(e.target.value) || 1
                                ),
                              })
                            }
                            className="mt-1 h-10 w-full rounded-xl border border-subtle bg-canvas px-2 text-sm"
                          />
                        </div>
                        <div className="flex gap-2 sm:col-span-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveEditGift(g.id)}
                            className="cursor-pointer rounded-full bg-ink px-3.5 py-2 text-xs font-medium text-surface"
                          >
                            Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGiftId(null);
                              setEditDraft(null);
                            }}
                            className="cursor-pointer text-xs text-ink-muted underline"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                            {g.category}
                          </span>
                          <p className="font-medium text-ink">{g.title}</p>
                          {g.note ? (
                            <p className="text-xs text-ink-muted">{g.note}</p>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="rounded-full border border-subtle bg-canvas px-3 py-1 text-xs font-medium text-ink">
                            Elegidos: {g.claimedCount} / {g.maxQuantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGiftId(g.id);
                              setEditDraft({
                                category: g.category,
                                title: g.title,
                                note: g.note ?? "",
                                maxQuantity: g.maxQuantity,
                                claimedCount: g.claimedCount,
                              });
                            }}
                            className="cursor-pointer text-xs font-medium text-ink underline underline-offset-2"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeleteResource("gifts", g.id)
                            }
                            className="cursor-pointer text-xs text-ink-muted underline underline-offset-2 hover:text-ink"
                          >
                            Borrar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
