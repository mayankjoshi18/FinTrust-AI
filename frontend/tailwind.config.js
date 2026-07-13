/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Space Grotesk'", 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          bg: '#050505',
          surface: '#0A0A0A',
          elevated: '#111111',
          border: '#1f2937',
        },
      },
    },
  },
  plugins: [],
}
