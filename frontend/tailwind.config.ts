import type { Config } from 'tailwindcss';
// HeroUI requiere su plugin para los tokens de diseño
const { heroui } = require('@heroui/react');

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    // Necesario para que HeroUI pueda purgar correctamente sus clases
    './node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {},
  },
  darkMode: 'class',
  plugins: [heroui()],
} satisfies Config;
