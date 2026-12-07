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
      {/* Protagonist Blush card (7 cols) — Date */}
      <article className="paper-grain relative overflow-hidden rounded-3xl border border-accent/35 bg-primary p-7 sm:p-9 md:col-span-7">
        <div className="relative z-10 flex flex-col justify-between gap-6 h-full">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
              Cuándo nos vemos
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/45 bg-surface/80 px-3.5 py-1 text-xs font-medium text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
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
            ) : null}
            <p className="mt-3 text-sm leading-relaxed text-ink/85 sm:text-base">
              {details.dateNote}
            </p>
          </div>
        </div>
      </article>

      {/* Secondary warm cotton card with quiet Stone border (5 cols) — Venue */}
      <article className="relative flex flex-col justify-between gap-6 rounded-3xl border border-subtle bg-surface p-7 shadow-[0_18px_40px_-28px_rgba(67,52,43,0.18)] sm:p-9 md:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
            Dónde
          </span>
          <span className="rounded-full bg-subtle/60 px-3 py-1 text-xs text-ink-muted">
            {details.isLocationConfirmed ? "Confirmado" : "En elección"}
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

        {details.isLocationConfirmed && details.mapUrl ? (
          <a
            href={details.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-accent bg-primary/50 px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:bg-primary"
          >
            Ver ubicación en el mapa
            <span aria-hidden="true">→</span>
          </a>
        ) : (
          <div className="border-t border-subtle pt-3 text-xs italic text-ink-muted">
            Te enviamos el pin por WhatsApp apenas lo señemos.
          </div>
        )}
      </article>
    </section>
  );
}
