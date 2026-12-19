import Link from "next/link";

/** Two seats joined by a short move. */
export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center gap-2.5 font-display text-xl font-bold tracking-tight"
    >
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <path
          d="M8 21C8 9 24 9 24 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="8" cy="23" r="5" fill="currentColor" />
        <circle cx="24" cy="23" r="5" className="fill-together" />
      </svg>
      SeatShift
    </Link>
  );
}
