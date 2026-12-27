/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brand: {
          50: '#E3F2FD',
          100: '#D2E9FC',
          200: '#AAC4F5',
          300: '#90CAF9',
          400: '#5EB2F7',
          500: '#2196F3',
          600: '#1976D2',
          700: '#1565C0',
          800: '#1054B0',
          900: '#0D47A1',
          950: '#071E47',
        },
      },
    },
  },
  plugins: [],
};
