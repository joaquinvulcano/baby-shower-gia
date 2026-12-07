import Link from "next/link";
import {
  resolveEventDetails,
  type EventConfig,
} from "@/config/event";
import type { RsvpActionState } from "@/lib/rsvp";
import {
  BotanicalSprig,
  HairlineDivider,
  WaxSealMonogram,
} from "@/components/BotanicalOrnament";
import { EventDetailsBento } from "@/components/EventDetailsBento";
import { MomentsGallery } from "@/components/MomentsGallery";
import { RsvpForm } from "@/components/RsvpForm";

interface InvitationExperienceProps {
  config: EventConfig;
  submitAction: (
    prevState: RsvpActionState,
    formData: FormData
  ) => Promise<RsvpActionState>;
}

export function InvitationExperience({
  config,
  submitAction,
}: InvitationExperienceProps) {
  const details = resolveEventDetails(config);

  return (
    <main className="relative flex-1 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      {/* Layered artisanal letterpress hero card */}
      <div className="animate-reveal relative mx-auto w-full max-w-3xl">
        {/* Offset Blush envelope backing sheet */}
        <div
          aria-hidden="true"
          className="paper-grain absolute -inset-1.5 -rotate-1 rounded-[2rem] border border-accent/30 bg-primary sm:-inset-3 sm:-rotate-[1.4deg]"
        />

        {/* Cotton-paper front sheet */}
        <section className="letterpress-frame relative rounded-[1.85rem] bg-surface px-6 py-11 text-center sm:px-14 sm:py-16">
          <div className="flex flex-col items-center">
            <WaxSealMonogram letter={config.babyName.charAt(0)} />

            <p className="mt-6 text-xs font-medium uppercase tracking-[0.28em] text-ink-muted">
              {config.parents}
            </p>

            <p className="mt-3 font-serif text-xl italic text-ink-muted sm:text-2xl">
              {config.heroTagline}
            </p>

            <h1 className="mt-2 font-serif text-6xl font-medium tracking-tight text-ink sm:text-8xl">
              {config.babyName}
            </h1>

            <BotanicalSprig className="mt-4 h-9 w-32 text-accent" />
          </div>

          <HairlineDivider />

          <div className="mx-auto max-w-xl space-y-4 text-base leading-relaxed text-ink/90 sm:text-lg">
            {config.welcomeLetter.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href="#confirmar"
              className="inline-flex items-center gap-2.5 rounded-full border border-accent/55 bg-primary px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-ink shadow-[0_12px_26px_-14px_rgba(67,52,43,0.38)] transition-all hover:-translate-y-0.5 hover:bg-primary-strong"
            >
              Confirmar asistencia
              <span aria-hidden="true">↓</span>
            </a>

            {config.gifts.pageEnabled ? (
              <Link
                href="/regalos"
                className="inline-flex items-center gap-2 rounded-full border border-subtle bg-canvas/80 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:border-accent hover:bg-primary/35"
              >
                Ver ideas de regalos
                <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </div>
        </section>
      </div>

      {/* Coordinates bento (Domingo 7 de febrero + Google Maps quick access) */}
      <div className="animate-reveal-delayed">
        <EventDetailsBento details={details} />

        {/* Optional ultrasound & baby bump video gallery */}
        <MomentsGallery gallery={config.gallery} />

        {/* Interactive RSVP & Gia keepsake capsule */}
        <RsvpForm
          babyName={config.babyName}
          parents={config.parents}
          rsvpDeadline={details.rsvpDeadline}
          submitAction={submitAction}
        />

        {/* Tucked-in invitation enclosure card linking to anonymous /regalos page */}
        {config.gifts.pageEnabled ? (
          <section
            aria-label="Lista de regalos sugeridos"
            className="mx-auto mt-10 flex w-full max-w-4xl flex-col items-center justify-between gap-5 rounded-3xl border border-subtle bg-surface/90 p-7 text-center shadow-[0_18px_40px_-30px_rgba(67,52,43,0.18)] sm:flex-row sm:p-9 sm:text-left"
          >
            <div>
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
                Lista de regalos sugeridos
              </span>
              <h2 className="mt-1.5 font-serif text-2xl font-medium text-ink sm:text-3xl">
                ¿Querías mirar ideas de regalos para {config.babyName}?
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
                El regalo no es para nada obligatorio: con que vengas a
                compartir el día con nosotros ya estamos más que contentos. Si
                igual tenías ganas de regalarle algo a {config.babyName},
                dejamos esta lista de ideas para que no se repitan los regalos.
              </p>
            </div>
            <Link
              href="/regalos"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-accent/60 bg-primary px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-primary-strong"
            >
              Abrir lista de regalos
              <span aria-hidden="true">→</span>
            </Link>
          </section>
        ) : null}
      </div>

      {/* Intimate stationery footer */}
      <footer className="mx-auto mt-16 max-w-xl pb-8 text-center">
        <BotanicalSprig className="mx-auto h-7 w-24 text-accent/80" />
        <p className="mt-3 font-serif text-2xl italic text-ink">
          Con amor, {config.parents} &amp; {config.babyName}
        </p>
        <p className="mt-1 text-xs uppercase tracking-[0.22em] text-ink-muted">
          Domingo 7 de febrero · Te esperamos
        </p>
      </footer>
    </main>
  );
}
