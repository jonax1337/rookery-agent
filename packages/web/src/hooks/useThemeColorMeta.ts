import { useEffect } from 'react';

/** Browser chrome per theme; the same values as `--background` in styles/index.css. */
const THEME_COLOR = { light: '#F3EBDD', dark: '#181B2F' } as const;

/**
 * index.html offers one theme-color per system colour scheme, but the app's
 * theme is a choice of its own. Point both metas at the chosen theme so the
 * browser chrome follows a manual toggle too.
 */
export function useThemeColorMeta(theme: string | undefined): void {
  useEffect(() => {
    if (theme !== 'light' && theme !== 'dark') return;
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = THEME_COLOR[theme];
    }
  }, [theme]);
}
