import type { ResolvedEventDetails } from "@/config/event";

interface EventDetailsBentoProps {
  details: ResolvedEventDetails;
}

export function EventDetailsBento({ details }: EventDetailsBentoProps) {
  return (
    <section
      aria-label="Coordenadas del encuentro"
      className="mx-auto mt-10 grid w-full max-w-4xl grid-cols-1 gap-5 md:grid-cols-12"
    >
      {/* Protagonist Blush card (6 cols) — Date */}
      <article className="paper-grain relative overflow-hidden rounded-3xl border border-accent/35 bg-primary p-7 sm:p-9 md:col-span-6">
        <div className="relative z-10 flex h-full flex-col justify-between gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
              Cuándo nos vemos
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/45 bg-surface/85 px-3.5 py-1 text-xs font-medium text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-ink" />
              {details.isDateConfirmed ? "Fecha confirmada" : "Save the Date"}
            </span>
          </div>

          <div>
            <h2 className="font-serif text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {details.dateHeadline}
            </h2>
            {details.timeLabel ? (
              <p className="mt-1.5 font-serif text-xl italic text-ink-muted">
                A partir de las {details.timeLabel}
              </p>
            ) : (
              <p className="mt-1.5 font-serif text-lg italic text-ink-muted">
                Horario por definir
              </p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-ink/85 sm:text-base">
              {details.dateNote}
            </p>
          </div>
        </div>
      </article>

      {/* Secondary warm cotton card with dedicated Google Maps quick-access box (6 cols) */}
      <article className="relative flex flex-col justify-between gap-6 rounded-3xl border border-subtle bg-surface p-7 shadow-[0_18px_40px_-28px_rgba(67,52,43,0.18)] sm:p-9 md:col-span-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
            Dónde · Ubicación
          </span>
          <span className="rounded-full bg-subtle/60 px-3 py-1 text-xs text-ink-muted">
            {details.isLocationConfirmed ? "Confirmado" : "Próximamente"}
          </span>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-medium leading-snug text-ink sm:text-3xl">
            {details.locationHeadline}
          </h2>
          {details.addressLabel ? (
            <p className="mt-1 text-sm font-medium text-ink-muted">
              {details.addressLabel}
            </p>
          ) : null}
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            {details.locationNote}
          </p>
        </div>

        {/* Dedicated Google Maps Quick-Access Block */}
        <div className="rounded-2xl border border-subtle bg-canvas/75 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-primary/60 text-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z"
                  />
                  <circle cx="12" cy="11" r="2.2" />
                </svg>
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.15em] text-ink">
                  Google Maps
                </p>
                <p className="text-xs text-ink-muted">
                  {details.mapUrl
                    ? "Acceso rápido para llegar directo"
                    : "Acá se activa el mapa apenas cerremos el lugar"}
                </p>
              </div>
            </div>

            {details.mapUrl ? (
              <a
                href={details.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-accent bg-primary px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:bg-primary-strong"
              >
                Abrir en Maps
                <span aria-hidden="true">→</span>
              </a>
            ) : (
              <span className="shrink-0 rounded-full border border-subtle bg-surface px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
                Pendiente
              </span>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}
