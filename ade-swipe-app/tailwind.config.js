/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          0: '#0B0C10',
          1: '#0F1115',
          2: '#111827',
        },
        accent: {
          techno: '#00E6FF',
          hard: '#FF2DF0',
          dnb: '#B6FF2E',
        },
      },
      borderRadius: {
        xl: '24px',
        '2xl': '32px',
      },
    },
  },
  plugins: [],
};


