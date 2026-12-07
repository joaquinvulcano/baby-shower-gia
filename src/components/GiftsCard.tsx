"use client";

import { useState } from "react";
import type { EventConfig } from "@/config/event";

interface GiftsCardProps {
  gifts: EventConfig["gifts"];
}

export function GiftsCard({ gifts }: GiftsCardProps) {
  const [copied, setCopied] = useState(false);

  if (!gifts.enabled) {
    return null;
  }

  async function handleCopyAlias() {
    if (!gifts.alias) return;
    try {
      await navigator.clipboard.writeText(gifts.alias);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      aria-label={gifts.title}
      className="mx-auto mt-12 w-full max-w-3xl rounded-3xl border border-subtle bg-surface/90 p-7 text-center shadow-[0_18px_40px_-30px_rgba(67,52,43,0.2)] sm:p-10"
    >
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-ink-muted">
        Tarjetita adjunta
      </p>
      <h2 className="mt-2 font-serif text-3xl font-medium text-ink">
        {gifts.title}
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
        {gifts.note}
      </p>

      {gifts.alias ? (
        <div className="mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-accent/40 bg-primary/40 px-5 py-3">
          <div className="text-left">
            <span className="block text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              Alias {gifts.aliasHolder ? `· ${gifts.aliasHolder}` : ""}
            </span>
            <span className="font-serif text-xl font-semibold text-ink">
              {gifts.alias}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyAlias}
            className="rounded-full border border-accent/60 bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-primary"
          >
            {copied ? "Copiado" : "Copiar alias"}
          </button>
        </div>
      ) : null}

      {gifts.wishlist.length > 0 ? (
        <ul className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
          {gifts.wishlist.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-subtle bg-canvas/70 px-4 py-3 text-sm text-ink"
            >
              <span className="font-medium">{item.label}</span>
              {item.note ? (
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {item.note}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
