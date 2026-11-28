import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Bot, House, Newspaper, PenLine, Shield } from "lucide-react";
import { SignedIn, SignedOut, UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { ThemeDeck, WorldScene } from "@/components/world";
import type { Lang, Role } from "@/lib/catalog-types";
import { touchProfile } from "@/lib/omzo.functions";

const THEME_KEY = {
  night: "themeNight",
  meadow: "themeMeadow",
  ocean: "themeOcean",
  spring: "themeSpring",
  summer: "themeSummer",
  autumn: "themeAutumn",
  winter: "themeWinter",
} as const;

export function Shell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const { user, isPending } = useCurrentUserState();
  const [role, setRole] = useState<Role | null>(null);
  const [open, setOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      setRole(null);
      return;
    }
    let live = true;
    touchProfile({ data: user.displayName || user.primaryEmail || "Lecteur" })
      .then((me) => {
        if (live) setRole(me.role);
      })
      .catch(() => {
        if (live) setRole(null);
      });
    return () => {
      live = false;
    };
  }, [user?.id]);

  const links = [
    { to: "/", label: t("navHome"), icon: House },
    { to: "/catalogue", label: t("navCatalog"), icon: BookOpen },
    { to: "/actualites", label: t("navNews"), icon: Newspaper },
    { to: "/assistant", label: t("navAssistant"), icon: Bot },
    { to: "/atelier", label: t("navStudio"), icon: PenLine },
  ] as const;

  return (
    <div className="dock min-h-screen">
      <WorldScene theme={theme} />
      <header className="sticky top-0 z-20 border-b border-border bg-bg/75 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-lg sm:text-xl">
            <svg viewBox="0 0 32 32" className="mark text-primary" aria-hidden>
              <path d="M16 2 L29 16 L16 30 L3 16 Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 8 L22 16 L16 24 L10 16 Z" fill="currentColor" />
            </svg>
            Novel Life
          </Link>
          <nav className="ml-4 hidden items-center gap-4 md:flex">
            {links.slice(1).map((item) => (
              <Link key={item.to} to={item.to} className="text-sm text-muted hover:text-fg">
                {item.label}
              </Link>
            ))}
            <Link to="/bibliotheque" className="text-sm text-muted hover:text-fg">
              {t("navLibrary")}
            </Link>
            {role === "admin" ? (
              <Link to="/admin" className="text-sm text-accent">
                {t("navAdmin")}
              </Link>
            ) : null}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center gap-2 md:flex">
              <label className="sr-only" htmlFor="lang">{t("langLabel")}</label>
              <select
                id="lang"
                className="field field-sm"
                value={lang}
                onChange={(event) => setLang(event.target.value as Lang)}
              >
                <option value="fr">FR</option>
                <option value="en">EN</option>
                <option value="es">ES</option>
                <option value="ja">JA</option>
              </select>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-expanded={themesOpen}
                onClick={() => setThemesOpen((v) => !v)}
              >
                {t(THEME_KEY[theme])}
              </button>
            </div>
            {isPending ? <span className="inline-block h-8 w-8 rounded-full bg-border" /> : null}
            <SignedOut>
              <Link to="/login" className="btn btn-primary btn-sm">
                {t("signIn")}
              </Link>
            </SignedOut>
            <SignedIn>
              <UserButton />
            </SignedIn>
            <button type="button" className="btn btn-ghost btn-sm md:hidden" onClick={() => setOpen((v) => !v)}>
              {open ? t("closeMenu") : t("openMenu")}
            </button>
          </div>
        </div>
        {themesOpen ? (
          <div className="absolute right-4 top-[calc(100%+0.35rem)] z-30 hidden w-[min(40rem,calc(100vw-2rem))] md:block">
            <ThemeDeck
              theme={theme}
              label={(id) => t(THEME_KEY[id])}
              onPick={(id) => {
                setTheme(id);
                setThemesOpen(false);
              }}
            />
          </div>
        ) : null}
        {open ? (
          <div className="grid gap-2 border-t border-border px-4 py-3 md:hidden">
            <label className="sr-only" htmlFor="lang-m">{t("langLabel")}</label>
            <select
              id="lang-m"
              className="field"
              value={lang}
              onChange={(event) => setLang(event.target.value as Lang)}
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="ja">日本語</option>
            </select>
            <p className="text-sm text-muted">{t("themeLabel")}</p>
            <ThemeDeck
              theme={theme}
              label={(id) => t(THEME_KEY[id])}
              onPick={(id) => {
                setTheme(id);
                setOpen(false);
              }}
            />
            <Link to="/bibliotheque" onClick={() => setOpen(false)}>{t("navLibrary")}</Link>
            {role === "admin" ? (
              <Link to="/admin" onClick={() => setOpen(false)} className="text-accent">{t("navAdmin")}</Link>
            ) : null}
          </div>
        ) : null}
      </header>
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
      <footer className="relative z-10 mx-auto max-w-6xl px-4 pb-8 pt-4 text-sm text-muted">
        <hr className="hairline mb-4" />
        <p className="font-display text-lg text-fg">{t("footerHouse")}</p>
        <p className="mt-2 flex gap-2"><Shield className="size-4 shrink-0 text-primary" />{t("security")}</p>
        <p className="mt-2">{t("paymentsNote")}</p>
        <p className="mt-2">{t("installHelp")}</p>
        <p className="mt-2">{t("playStore")}</p>
      </footer>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-bg/95 backdrop-blur md:hidden">
        {links.map((item) => (
          <Link key={item.to} to={item.to} className="flex min-h-14 flex-col items-center justify-center gap-1 text-xs text-muted">
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
