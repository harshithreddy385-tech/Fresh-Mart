/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: 'var(--brand-primary, #10b981)',
          hover: 'var(--brand-primary-hover, #059669)',
          soft: 'var(--brand-primary-soft, rgba(16, 185, 129, 0.12))',
          accent: 'var(--brand-accent, #f59e0b)',
        },
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        float: 'floatSlow 4s ease-in-out infinite',
        'fade-in-up': 'fadeInUp 0.35s ease-out forwards',
      },
    },
  },
  plugins: [],
};
