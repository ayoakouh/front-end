import forms from '@tailwindcss/forms'
import containerQueries from '@tailwindcss/container-queries'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brandDark: '#0e1015',
        cardDark: '#161820',
        inputDark: '#1f222b',
        borderDark: '#262935',
        indigoAccent: '#6366f1',
        indigoAccentHover: '#5254e0',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [forms, containerQueries],
}