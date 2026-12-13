/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F7F4EC',
        surface: '#FFFDF8',
        ink: '#16211D',
        muted: '#5F6B63',
        line: '#DDE2D8',
        palm: '#1E5B4B',
        'palm-dark': '#143F34',
        mango: '#E8A33D',
        clay: '#B04A32',
        sky: '#3B6EA5',
        success: '#2F7D5C',
        warning: '#B7791F',
        danger: '#B04A32',
      },
      fontFamily: {
        sans: ['Archivo', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
}
