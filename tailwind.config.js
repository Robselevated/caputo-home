/** @type {import('tailwindcss').Config} */
// Tokens follow docs/DESIGN_DIRECTION.md.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ground: '#F8F5EE',
        surface: '#FFFEFB',
        ink: { DEFAULT: '#2D2F22', 2: '#69664F', 3: '#7D775E' },
        hairline: '#ECE5D6',
        field: { DEFAULT: '#D9CFB9', dashed: '#C9BDA3' },
        control: '#E9DFCD',
        track: '#DCCFB6',
        olive: { DEFAULT: '#5A5D40', dark: '#45482F', soft: '#6F7253', pale: '#ECE9D8', tint: '#E6E6D3' },
        butter: { DEFAULT: '#ECD591', ink: '#54451A' },
        sage: '#DFE0C9',
        blush: '#EDD3C1',
        good: '#4D5A2B',
        off: '#CBBFA6',
        danger: { ink: '#7C3413', tile: '#F3D9C8' },
        store: {
          pilgrims: { tile: '#DFE0C9', ink: '#45482F' },
          costco: { tile: '#E9DFCD', ink: '#4C4430' },
          grocery: { tile: '#F3E3B4', ink: '#54451A' },
          other: { tile: '#ECE5D6', ink: '#45482F' },
        },
      },
      fontFamily: {
        heading: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['Figtree', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        hero: '28px',
        store: '26px',
        tile: '22px',
        bar: '18px',
        row: '16px',
        sm2: '14px',
      },
      boxShadow: {
        toast: '0 10px 30px rgba(45, 47, 34, 0.25)',
        sheet: '0 -8px 32px rgba(45, 47, 34, 0.18)',
      },
      keyframes: {
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-down': {
          '0%': { opacity: '0', transform: 'translateY(-12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'check-off': {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.18)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'sheet-up': 'sheet-up 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)',
        'fade-in': 'fade-in 0.2s ease-out forwards',
        'slide-down': 'slide-down 0.2s ease-out forwards',
        'check-off': 'check-off 0.15s ease-out',
      },
    },
  },
  plugins: [],
}
