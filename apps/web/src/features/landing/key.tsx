import type { ReactNode } from "react";

type KeyProps = { className: string; children: ReactNode };

/** One entry in the key beside a plan. */
export function Key({ className, children }: KeyProps) {
  return (
    <li className="flex items-center gap-3">
      <span className={`size-4 rounded-full ${className}`} />
      {children}
    </li>
  );
}
