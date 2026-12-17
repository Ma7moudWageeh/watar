/** @type {import('tailwindcss').Config} */
const neutralCharcoal = {
  50: '#f7f7f7',
  100: '#e3e4e4',
  200: '#c8caca',
  300: '#b4b8b8',
  400: '#868989',
  500: '#6b6e6e',
  600: '#494c4c',
  700: '#2A2C2C',
  800: '#202222',
  900: '#161717',
  950: '#111111',
};

export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
        display: ['Inter', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
      },
      colors: {
        slate: neutralCharcoal,
        gray: neutralCharcoal,
        zinc: neutralCharcoal,
        'bg-base': '#111111',
        'bg-surface': '#161717',
        'bg-card': '#202222',
        'accent': '#CCFF00',
        'watar-bg': '#111111',
        'watar-surface': '#161717',
        'watar-card': '#202222',
        'watar-border': '#2A2C2C',
        'watar-border-subtle': '#363939',
        'watar-lime': '#CCFF00',
        'watar-active': '#10B981',
        'watar-frozen': '#38BDF8',
        'watar-expiring': '#F97316',
        'watar-expired': '#F43F5E',
        'watar-birthday': '#FACC15',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-in-out',
        'slide-up': 'slideUp 0.25s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
