/** @type {import('tailwindcss').Config} */
// Material 3 Expressive: roles de color tonales, formas grandes/pill,
// tipografía enfatizada y movimiento con rebote (spring).
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Roboto Flex"', '"Google Sans"', 'system-ui', 'Roboto', 'sans-serif'],
      },
      colors: {
        m3: {
          surface: '#0F1914',
          surfaceContainer: '#17261E',
          surfaceContainerHigh: '#20352A',
          surfaceContainerHighest: '#2A4537',
          onSurface: '#F5F3EC',
          onSurfaceVariant: '#D4DDD6',
          primary: '#FFD56B',
          onPrimary: '#3D2600',
          primaryContainer: '#8C1D24',
          onPrimaryContainer: '#FFE6E6',
          secondary: '#A6D8B8',
          secondaryContainer: '#234B36',
          onSecondaryContainer: '#E6F7EC',
          tertiary: '#FFB3B3',
          tertiaryContainer: '#6E1F27',
          onTertiaryContainer: '#FFE5E5',
          outline: '#8FA899',
          outlineVariant: '#365344',
        },
      },
      borderRadius: { '4xl': '2rem', '5xl': '2.5rem' },
      animation: {
        pop: 'pop .45s cubic-bezier(.34,1.56,.64,1)',
        flip: 'flip .55s cubic-bezier(.34,1.3,.64,1)',
        floaty: 'floaty 7s ease-in-out infinite',
        bulb: 'bulb 1s steps(1) infinite',
        wiggle: 'wiggle .5s ease-in-out',
        rise: 'rise .5s cubic-bezier(.34,1.56,.64,1)',
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(.9)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        flip: { '0%': { transform: 'rotateX(88deg)' }, '100%': { transform: 'rotateX(0)' } },
        floaty: { '0%,100%': { transform: 'translateY(0) rotate(0deg)' }, '50%': { transform: 'translateY(-14px) rotate(4deg)' } },
        bulb: { '0%,49%': { opacity: 1, filter: 'brightness(1.5)' }, '50%,100%': { opacity: .35 } },
        wiggle: { '0%,100%': { transform: 'rotate(0)' }, '25%': { transform: 'rotate(-3deg) scale(1.04)' }, '75%': { transform: 'rotate(3deg) scale(1.04)' } },
        rise: { '0%': { transform: 'translateY(24px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
      },
    },
  },
  plugins: [],
};
