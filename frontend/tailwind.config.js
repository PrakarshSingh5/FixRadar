/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0a0b0f',
          800: '#0f1117',
          700: '#161b27',
          600: '#1e2535',
          500: '#252d3d',
        },
      },
    },
  },
  plugins: [],
}
