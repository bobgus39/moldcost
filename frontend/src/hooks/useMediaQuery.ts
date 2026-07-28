import { useCallback, useSyncExternalStore } from 'react';

/** Suscribe el componente a una media query CSS. */
export function useMediaQuery(query: string): boolean {
  const suscribir = useCallback(
    (alCambiar: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', alCambiar);
      return () => mql.removeEventListener('change', alCambiar);
    },
    [query]
  );

  const leer = useCallback(() => window.matchMedia(query).matches, [query]);

  // En SSR/prerender asumimos escritorio; el cliente rehidrata con el valor real.
  return useSyncExternalStore(suscribir, leer, () => false);
}

/** < 640 px — breakpoint `sm` de Tailwind. */
export const useEsMovil = () => useMediaQuery('(max-width: 639px)');

/** < 1024 px — móvil o tablet (breakpoint `lg` de Tailwind). */
export const useEsMovilOTablet = () => useMediaQuery('(max-width: 1023px)');
