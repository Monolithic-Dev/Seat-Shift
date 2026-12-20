const BASE =
  "inline-flex min-h-12 items-center justify-center rounded-full px-6 font-medium transition duration-200 active:scale-[0.98]";

export const PRIMARY_BUTTON = `${BASE} bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60`;
export const SECONDARY_BUTTON = `${BASE} border border-control bg-surface/60 text-ink hover:bg-surface`;

const SMALL =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";

export const SMALL_PRIMARY_BUTTON = `${SMALL} bg-primary text-on-primary hover:bg-primary-hover`;
export const SMALL_BUTTON = `${SMALL} border border-control bg-surface text-ink hover:bg-ink/6`;
export const QUIET_BUTTON = `${SMALL} text-ink hover:bg-ink/8`;
