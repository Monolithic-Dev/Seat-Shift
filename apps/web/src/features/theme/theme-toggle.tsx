"use client";

import { setTheme, useTheme } from "./theme";

export function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={theme ? `Switch to ${next} theme` : "Switch theme"}
      className="group grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-ink/8"
    >
      {/* A sun whose rays fold away as the moon's shadow slides across it. */}
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
        <mask id="theme-moon">
          <rect width="24" height="24" fill="white" />
          <circle
            cx="17"
            cy="7"
            r="6.5"
            fill="black"
            className="translate-x-3 -translate-y-3 transition-transform duration-500 dark:translate-x-0 dark:translate-y-0"
          />
        </mask>
        <circle
          cx="12"
          cy="12"
          r="5"
          fill="currentColor"
          mask="url(#theme-moon)"
          className="origin-center transition-transform duration-500 dark:scale-165"
        />
        <g
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="origin-center transition-transform duration-500 dark:rotate-90 dark:scale-0"
        >
          <path d="M12 1.8v2M12 20.2v2M1.8 12h2M20.2 12h2M4.8 4.8l1.4 1.4M17.8 17.8l1.4 1.4M4.8 19.2l1.4-1.4M17.8 6.2l1.4-1.4" />
        </g>
      </svg>
    </button>
  );
}
