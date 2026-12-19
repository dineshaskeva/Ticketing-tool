/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EEF8EC',
          100: '#DCFCE7',
          200: '#A8EC9F',
          300: '#7FD63B',
          400: '#3DC838',
          500: '#3DC838',
          600: '#2E9E2B',
          700: '#237820',
          800: '#14532D',
          900: '#0F3D22',
        },
        ink: {
          800: '#1A2314',
          900: '#10180C',
        },
      },
    },
  },
  plugins: [],
}
