/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pord: { DEFAULT: '#2EE06F', dark: '#14B455', haze: '#B8F5CB' },
        plecc: { DEFAULT: '#9B5CFF', dark: '#7434F0', soft: '#E6D9FF' },
        up: '#1FD05C',
        down: '#FF5B37',
        ig: { line: '#DBDBDB', sub: '#737373', link: '#00376B', blue: '#0095F6' },
      },
      fontFamily: {
        sys: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
