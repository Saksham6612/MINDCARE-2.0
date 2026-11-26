/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        mc: {
          bg: '#F8F7FC',
          surface: '#FFFFFF',
          primary: '#55418D',
          'primary-hover': '#463477',
          lavender: '#EDE8F7',
          teal: '#299C91',
          'teal-soft': '#E6F5F3',
          text: '#252238',
          muted: '#777487',
          border: '#E8E5EF',
        },
      },
      borderRadius: {
        xl: '14px',
        '2xl': '16px',
      },
    },
  },
  plugins: [],
}
