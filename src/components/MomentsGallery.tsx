import type { EventConfig } from "@/config/event";

interface MomentsGalleryProps {
  gallery: EventConfig["gallery"];
}

export function MomentsGallery({ gallery }: MomentsGalleryProps) {
  if (!gallery.enabled || gallery.items.length === 0) {
    return null;
  }

  const gridColsClass =
    gallery.items.length === 1
      ? "max-w-md grid-cols-1"
      : gallery.items.length === 2
        ? "max-w-3xl grid-cols-1 sm:grid-cols-2"
        : "max-w-4xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section
      aria-label={gallery.title}
      className="mx-auto mt-12 w-full max-w-4xl"
    >
      <div className="text-center">
        <span className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
          Álbum de la espera
        </span>
        <h2 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
          {gallery.title}
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">
          {gallery.subtitle}
        </p>
      </div>

      <div className={`mx-auto mt-8 grid gap-7 ${gridColsClass}`}>
        {gallery.items.map((item, idx) => (
          <figure
            key={item.id}
            className={`relative rounded-2xl border border-subtle bg-surface p-3.5 pb-5 shadow-[0_20px_45px_-28px_rgba(67,52,43,0.28)] transition-transform duration-300 hover:rotate-0 ${
              idx % 2 === 0 ? "sm:-rotate-1" : "sm:rotate-1"
            }`}
          >
            {/* Subtle washi paper tape strip at top */}
            <span
              aria-hidden="true"
              className="absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-1 rounded-sm border border-accent/25 bg-primary/75 backdrop-blur-[1px]"
            />

            <div className="overflow-hidden rounded-xl border border-subtle/80 bg-canvas">
              {item.type === "video" ? (
                <video
                  src={item.src}
                  poster={item.poster}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-square w-full bg-ink/5 object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.src}
                  alt={item.caption || "Postal de Gia"}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              )}
            </div>

            {item.caption ? (
              <figcaption className="mt-3.5 px-1 text-center font-serif text-lg italic leading-snug text-ink">
                {item.caption}
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>
    </section>
  );
}
