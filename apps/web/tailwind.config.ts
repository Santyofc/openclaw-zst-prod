import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0f172a',
        mist: '#e2e8f0',
        sand: '#f8fafc',
        brand: '#0f766e',
        alert: '#b91c1c',
      },
    },
  },
  plugins: [],
};

export default config;

