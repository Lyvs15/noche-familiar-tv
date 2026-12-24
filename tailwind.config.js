/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
      animation: { pop: 'pop .35s ease-out', flip: 'flip .5s ease-out' },
      keyframes: {
        pop: { '0%': { transform: 'scale(.92)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        flip: { '0%': { transform: 'rotateX(90deg)' }, '100%': { transform: 'rotateX(0)' } },
      },
    },
  },
  plugins: [],
};
