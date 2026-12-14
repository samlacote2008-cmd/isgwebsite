"use client";

import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { DotField } from "@/components/dot-field";

const GROUP = "https://www.roblox.com/groups/8404173/Illuminate-Studios-Games";
const JET = "https://www.roblox.com/games/7328022396/JET-Mini-Airport-Tycoon";
const LINKEDIN = "https://www.linkedin.com/company/illuminate-studios-games";

const links = [
  { href: GROUP, label: "Tech Store Empire" },
  { href: JET, label: "Mini Airport Tycoon" },
  { href: GROUP, label: "Roblox" },
  { href: LINKEDIN, label: "LinkedIn" },
];

/** Shared outer box for sun/moon so the toggle swap never shifts layout. */
const THEME_ICON_BOX = 24;
const THEME_ICON_CLASS = "block size-6";

function SunIcon() {
  return (
    <svg
      width={THEME_ICON_BOX}
      height={THEME_ICON_BOX}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      className={THEME_ICON_CLASS}
    >
      <circle cx="12" cy="12" r="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 2.75v2.1M12 19.15v2.1M2.75 12h2.1M19.15 12h2.1M5.22 5.22l1.48 1.48M17.3 17.3l1.48 1.48M18.78 5.22l-1.48 1.48M6.7 17.3l-1.48 1.48"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width={THEME_ICON_BOX}
      height={THEME_ICON_BOX}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      className={THEME_ICON_CLASS}
    >
      <path
        d="M13.35 3.55a7.1 7.1 0 1 0 7.1 9.85 6.25 6.25 0 1 1-7.1-9.85z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const DARK = "(prefers-color-scheme: dark)";

function subscribeTheme(update: () => void) {
  const media = window.matchMedia(DARK);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

function readTheme() {
  const stored = localStorage.getItem("isg-theme");
  return stored === "night" || (stored !== "day" && window.matchMedia(DARK).matches);
}

export function Home() {
  const preferred = useSyncExternalStore(subscribeTheme, readTheme, () => null);
  const [override, setOverride] = useState<boolean | null>(null);
  const night = override ?? preferred ?? false;

  useLayoutEffect(() => {
    if (preferred === null) return;
    document.documentElement.classList.toggle("night", night);
  }, [night, preferred]);

  function toggleTheme() {
    const next = !night;
    localStorage.setItem("isg-theme", next ? "night" : "day");
    setOverride(next);
  }

  return (
    <div className={night ? "night bg-background text-foreground" : "bg-background text-foreground"}>
      <div className="flex h-dvh flex-col">
        <header className="theme-switch flex h-21 shrink-0 justify-end px-3.5 pt-2.5 md:h-22 md:px-6.5 md:pt-3.5">
          <button
            type="button"
            className="grid size-13 shrink-0 place-items-center text-foreground active:opacity-70"
            onClick={toggleTheme}
            aria-label="Dark mode"
            aria-pressed={night}
          >
            <span className="grid size-6 place-items-center">
              {preferred !== null && (night ? <MoonIcon /> : <SunIcon />)}
            </span>
          </button>
        </header>

        <div className="hero-slot min-h-0 flex-1">
          <DotField night={night} />
        </div>

        <footer className="flex shrink-0 flex-col gap-4 px-4 pb-4 pt-3 sm:px-8 md:flex-row md:items-end md:justify-between md:gap-8 md:pb-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <img
                src={night ? "/brand/mark.png" : "/brand/mark-dark.png"}
                alt=""
                width={22}
                height={22}
                className="size-[22px] object-contain"
                draggable={false}
              />
              <p className="text-sm">Illuminate Studios</p>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
              <span>Independent game studio.</span>
              <span className="inline-flex items-center gap-1">
                Exclusively on
                <span className="inline-flex size-[1.1em] shrink-0 translate-y-px items-center justify-center">
                  <img
                    src={night ? "/brand/roblox-white.svg" : "/brand/roblox-black.svg"}
                    alt=""
                    aria-label="Roblox"
                    width={15}
                    height={15}
                    className="size-full object-contain"
                    draggable={false}
                  />
                </span>
              </span>
            </p>
            <dl className="mt-4 grid grid-cols-4 gap-x-2 gap-y-3 sm:gap-x-8">
              <div className="min-w-0">
                <dd className="text-base tracking-tight sm:text-lg">400k+</dd>
                <dt className="mt-1 text-[11px] leading-snug text-muted sm:text-xs">
                  Peak Monthly Active Users
                </dt>
              </div>
              <div className="min-w-0">
                <dd className="text-base tracking-tight sm:text-lg">2M+</dd>
                <dt className="mt-1 text-[11px] leading-snug text-muted sm:text-xs">Play sessions</dt>
              </div>
              <div className="min-w-0">
                <dd className="text-base tracking-tight sm:text-lg">33k</dd>
                <dt className="mt-1 text-[11px] leading-snug text-muted sm:text-xs">
                  Community members
                </dt>
              </div>
              <div className="min-w-0">
                <dd className="text-base tracking-tight sm:text-lg">10k</dd>
                <dt className="mt-1 text-[11px] leading-snug text-muted sm:text-xs">Favorites</dt>
              </div>
            </dl>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="text-foreground/80 transition-colors hover:text-accent active:opacity-70"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </footer>
        <div className="footer-lift shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
}
