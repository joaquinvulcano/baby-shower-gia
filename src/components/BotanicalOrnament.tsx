export function WaxSealMonogram({ letter = "G" }: { letter?: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative inline-flex h-20 w-20 items-center justify-center rounded-full bg-primary shadow-[0_10px_24px_-10px_rgba(67,52,43,0.32),inset_0_2px_5px_rgba(255,252,245,0.65),inset_0_-3px_6px_rgba(185,162,146,0.55)]"
    >
      <div className="flex h-15 w-15 items-center justify-center rounded-full border border-accent/55 bg-primary/80">
        <span className="font-serif text-3xl italic font-medium tracking-tight text-ink select-none">
          {letter}
        </span>
      </div>
    </div>
  );
}

export function BotanicalSprig({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 36"
      fill="none"
      className={className}
    >
      <path
        d="M8 26C36 22 68 17 112 10"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M32 22C27 14 19 11 14 13C18 19 25 22 32 22Z"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M54 19C50 10 42 7 37 9C41 15 47 18 54 19Z"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M78 15C74 7 66 5 61 7C65 12 71 15 78 15Z"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M44 20.5C50 26 58 28 64 25.5C59 21 51 19.5 44 20.5Z"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M70 16.5C76 22 84 23.5 90 21C85 17 77 15.5 70 16.5Z"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <circle cx="98" cy="12" r="2" fill="currentColor" fillOpacity="0.45" />
      <circle cx="106" cy="8" r="1.5" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}

export function HairlineDivider() {
  return (
    <div
      aria-hidden="true"
      className="my-8 flex items-center justify-center gap-4 text-accent"
    >
      <span className="h-px w-16 bg-subtle sm:w-24" />
      <span className="inline-block h-1.5 w-1.5 rotate-45 border border-accent" />
      <span className="h-px w-16 bg-subtle sm:w-24" />
    </div>
  );
}
