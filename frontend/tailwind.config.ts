import type { Config } from 'tailwindcss';
import path from 'node:path';
// HeroUI requiere su plugin para los tokens de diseño
const { heroui } = require('@heroui/react');

// @heroui/theme no vive en ./node_modules: con workspaces npm lo anida dentro de
// @heroui/react. Resolvemos su ruta real para que Tailwind pueda generar las
// clases (incluidas las responsive) que usan los componentes de HeroUI.
const temaHeroUI = path
  .join(
    path.dirname(
      require.resolve('@heroui/theme/package.json', {
        paths: [path.dirname(require.resolve('@heroui/react/package.json'))],
      })
    ),
    'dist/**/*.{js,ts,jsx,tsx}'
  )
  .replace(/\\/g, '/'); // fast-glob solo acepta separadores POSIX

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    temaHeroUI,
  ],
  theme: {
    extend: {
      screens: {
        // Breakpoint extra para móviles anchos (Tailwind arranca en sm = 640 px)
        xs: '420px',
      },
    },
  },
  darkMode: 'class',
  plugins: [heroui()],
} satisfies Config;
