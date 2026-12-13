import { cssVarName, themeById, type ThemeTokens } from './themes';

const KEY = 'theme-id';

/** Writes the theme's tokens as CSS variables on <html>; every screen reads them. */
export function applyTheme(id: string | undefined): void {
  const theme = themeById(id);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme.tokens) as [keyof ThemeTokens, string][]) root.style.setProperty(cssVarName(k), v);
  root.style.colorScheme = theme.kind;
  root.dataset.theme = theme.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.tokens.bg);
  try { localStorage.setItem(KEY, theme.id); } catch { /* private mode */ }
}

/** Applies the last used theme before the database opens, so there is no flash of the default colours. */
export function applyCachedTheme(): void {
  let id: string | undefined;
  try { id = localStorage.getItem(KEY) ?? undefined; } catch { /* ignore */ }
  applyTheme(id);
}
