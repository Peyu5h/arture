export const THEMES = ["graphite", "paper", "ink", "slate", "cobalt", "citron"] as const;
export type Theme = (typeof THEMES)[number];
export const themeName = (t: Theme) =>
  t === "graphite" ? "Arture" : t[0]!.toUpperCase() + t.slice(1);
export const THEME_KEY = "arture-theme";

// runs before first paint so the stored theme never flashes
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(${JSON.stringify(THEMES)}.indexOf(t)>-1)document.documentElement.dataset.theme=t}catch(e){}`;

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
}

// swatch only: each theme's page tone and signature mark
export const SWATCH: Record<Theme, [string, string]> = {
  graphite: ["#f7f5f0", "#e5482a"],
  paper: ["#f7f4ec", "#3f3a2e"],
  ink: ["#ffffff", "#000000"],
  slate: ["#f6f8fb", "#334155"],
  cobalt: ["#f7f9fd", "#2f5fe0"],
  citron: ["#fbfbf2", "#c5e83c"],
};
