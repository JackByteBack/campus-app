/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './lib/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: '#141414',
        paper: '#ffffff',
        surface: '#ffffff',
        line: '#e0e0e0',
        muted: '#707070',
        accent: '#0066ff',
      },
      borderRadius: {
        card: '24px',
      },
    },
  },
  plugins: [],
};
