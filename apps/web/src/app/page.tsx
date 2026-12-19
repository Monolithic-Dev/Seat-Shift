import { AccountMenu, AuthActions } from "@/features/landing/auth-actions";
import { Landing } from "@/features/landing/landing";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { Logo } from "@/shared/ui/logo";

const SECTIONS = [
  { href: "#room", name: "Templates" },
  { href: "#simulate", name: "Simulate" },
  { href: "#optimize", name: "Optimize" },
];

export default function HomePage() {
  return (
    <>
      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4">
        <Logo />
        <nav aria-label="On this page" className="flex gap-1 max-md:hidden">
          {SECTIONS.map(({ href, name }) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium hover:bg-ink/8"
            >
              {name}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <AccountMenu />
        </div>
      </header>
      <Landing actions={<AuthActions />} />
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-muted">
          <Logo />
          <p>The rooms and guests on this page are examples.</p>
        </div>
      </footer>
    </>
  );
}
