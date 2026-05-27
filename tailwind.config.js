/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#0f0f0f',
          surface: '#1a1a1a',
          elevated: '#2a2a2a',
        },
        accent: {
          DEFAULT: '#06b6d4', // cyan-500
          hover: '#0891b2',
        },
        priority: {
          high: '#ef4444',
          medium: '#f59e0b',
          low: '#6b7280',
        },
      },
    },
  },
  plugins: [],
}
