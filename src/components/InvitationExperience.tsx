import {
  resolveEventDetails,
  type EventConfig,
} from "@/config/event";
import type { RsvpActionState } from "@/app/actions/rsvp";
import {
  BotanicalSprig,
  HairlineDivider,
  WaxSealMonogram,
} from "@/components/BotanicalOrnament";
import { EventDetailsBento } from "@/components/EventDetailsBento";
import { RsvpForm } from "@/components/RsvpForm";
import { GiftsCard } from "@/components/GiftsCard";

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

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#confirmar"
              className="inline-flex items-center gap-2.5 rounded-full border border-accent/55 bg-primary px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-ink shadow-[0_12px_26px_-14px_rgba(67,52,43,0.38)] transition-all hover:-translate-y-0.5 hover:bg-primary-strong"
            >
              Confirmar asistencia
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>
      </div>

      {/* Asymmetric coordinates bento */}
      <div className="animate-reveal-delayed">
        <EventDetailsBento details={details} />

        {/* Interactive RSVP & Gia keepsake capsule */}
        <RsvpForm
          babyName={config.babyName}
          parents={config.parents}
          submitAction={submitAction}
        />

        {/* Optional Gift Card (hidden until enabled in src/config/event.ts) */}
        <GiftsCard gifts={config.gifts} />
      </div>

      {/* Intimate stationery footer */}
      <footer className="mx-auto mt-16 max-w-xl pb-8 text-center">
        <BotanicalSprig className="mx-auto h-7 w-24 text-accent/80" />
        <p className="mt-3 font-serif text-2xl italic text-ink">
          Con amor, {config.parents} &amp; {config.babyName}
        </p>
        <p className="mt-1 text-xs uppercase tracking-[0.22em] text-ink-muted">
          Febrero · Te esperamos
        </p>
      </footer>
    </main>
  );
}
