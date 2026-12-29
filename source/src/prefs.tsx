import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { setUiLang } from "./i18n";

export type Theme = "light" | "dark";
export type Lang = "ar" | "en";

type Prefs = {
  theme: Theme;
  lang: Lang;
  toggleTheme: () => void;
  toggleLang: () => void;
};

const PrefsContext = createContext<Prefs>({
  theme: "light",
  lang: "ar",
  toggleTheme: () => {},
  toggleLang: () => {},
});

export const usePrefs = () => useContext(PrefsContext);

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem("qwafel-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {}
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function initialLang(): Lang {
  try {
    return localStorage.getItem("qwafel-lang") === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [lang, setLang] = useState<Lang>(initialLang);
  // Keep the tr() helper in sync before children render in the new language.
  setUiLang(lang);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("qwafel-theme", theme);
    } catch {}
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0a1626" : "#013a75");
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem("qwafel-lang", lang);
    } catch {}
  }, [lang]);

  return (
    <PrefsContext.Provider
      value={{
        theme,
        lang,
        toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
        toggleLang: () => setLang((l) => (l === "en" ? "ar" : "en")),
      }}
    >
      {children}
    </PrefsContext.Provider>
  );
}
