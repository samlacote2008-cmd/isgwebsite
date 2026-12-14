"use client";

import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { DotField } from "@/components/dot-field";

const STORE = "https://www.roblox.com/games/18905872211/Tech-Store-Empire";
const JET = "https://www.roblox.com/games/7328022396/JET-Mini-Airport-Tycoon";
const GROUP = "https://www.roblox.com/groups/8404173/Illuminate-Studios-Games";
const LINKEDIN = "https://www.linkedin.com/company/illuminate-studios-games";

const links = [
  { href: STORE, label: "Tech Store Empire" },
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
      <div className="flex h-dvh w-full min-w-0 max-w-full flex-col overflow-x-clip">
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

        <div className="studio-stack shrink-0">
          <p className="studio-name">
            <img
              src={night ? "/brand/mark.png" : "/brand/mark-dark.png"}
              alt=""
              width={18}
              height={18}
              draggable={false}
            />
            Illuminate Studios
          </p>
          <p className="studio-line">
            <span>Independent game studio.</span>
            <span className="studio-on">
              Exclusively on
              <img
                src={night ? "/brand/roblox-white.svg" : "/brand/roblox-black.svg"}
                alt="Roblox"
                width={14}
                height={14}
                draggable={false}
              />
            </span>
          </p>
        </div>
        <footer className="scene-banner shrink-0">
          <div className="landscape" aria-hidden="true">
            <img src="/hero/landscape-4.jpg" alt="" />
            <img src="/hero/landscape-5.jpg" alt="" />
            <img src="/hero/landscape-3.jpg" alt="" />
          </div>
          <dl className="stat-card">
            <div>
              <dd>400k+</dd>
              <dt>Peak Monthly Active Users</dt>
            </div>
            <div>
              <dd>2M+</dd>
              <dt>Play sessions</dt>
            </div>
            <div>
              <dd>33k</dd>
              <dt>Community members</dt>
            </div>
            <div>
              <dd>10k</dd>
              <dt>Favorites</dt>
            </div>
          </dl>
        </footer>
        <nav className="scene-links shrink-0">
          {links.map((link) => (
            <a key={link.label} href={link.href} target="_blank" rel="noreferrer">
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
