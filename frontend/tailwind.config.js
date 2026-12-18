/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#070f26',
          900: '#0f1c3f',
          800: '#162a5c',
          700: '#1d3a7d',
          600: '#254ba1',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 28, 63, 0.06), 0 1px 2px -1px rgba(15, 28, 63, 0.04)',
        elevated: '0 10px 25px -5px rgba(15, 28, 63, 0.08), 0 8px 10px -6px rgba(15, 28, 63, 0.04)',
      },
    },
  },
  plugins: [],
};
