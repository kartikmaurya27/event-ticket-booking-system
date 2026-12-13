/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        canvas: '#F5F7FA',
        surface: '#FFFFFF',
        brand: {
          DEFAULT: '#2B3A67',
          hover: '#1E294B',
        },
        obsidian: '#181C24',
        'cool-grey': '#646E82',
        mist: '#E2E7F0',
        mint: {
          DEFAULT: '#1D8A62',
          hover: '#176F4F',
        },
        ruby: {
          DEFAULT: '#D63649',
          hover: '#B82B3C',
        },
      },
    },
  },
  plugins: [],
};
