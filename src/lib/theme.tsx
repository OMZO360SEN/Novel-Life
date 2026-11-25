import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const THEMES = ["night", "meadow", "ocean", "spring", "summer", "autumn", "winter"] as const;
export type ThemeId = (typeof THEMES)[number];

type Ctx = { theme: ThemeId; setTheme: (t: ThemeId) => void };

const ThemeContext = createContext<Ctx | null>(null);

function isTheme(v: string | null): v is ThemeId {
  return THEMES.includes(v as ThemeId);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("night");
  useEffect(() => {
    const saved = localStorage.getItem("omzo-theme");
    if (isTheme(saved)) setThemeState(saved);
  }, []);
  const setTheme = (next: ThemeId) => {
    setThemeState(next);
    localStorage.setItem("omzo-theme", next);
    document.documentElement.dataset.theme = next;
  };
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("theme");
  return ctx;
}
