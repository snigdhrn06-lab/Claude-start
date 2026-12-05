/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#04060D', 900: '#070B18', 800: '#0B1124', 700: '#141B33', 600: '#1C2544' },
        line: 'rgba(255,255,255,.10)',
        paper: '#F4EFE6',
        mute: '#8B93A7',
        gold: { DEFAULT: '#F6B94A', soft: '#FFE0A0' },
        teal: '#35D0BA',
        ember: '#EF5350',
        blue: '#5B7CFF',
        green: '#63E6A5',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        display: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        deva: ['"Noto Sans Devanagari"', 'sans-serif'],
      },
      borderRadius: { xl2: '20px' },
    },
  },
  plugins: [],
};
