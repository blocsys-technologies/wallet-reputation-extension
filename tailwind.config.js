/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,html}',
    './src/popup/**/*.html',
    './src/options/**/*.html',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        charcoal: {
          50: '#f6f7f8',
          100: '#ebedef',
          200: '#cdd2d7',
          300: '#9ea7b1',
          400: '#6c7884',
          500: '#4a545f',
          600: '#3a434c',
          700: '#2f363d',
          800: '#1f242a',
          900: '#13161a',
          950: '#0a0c0f',
        },
        emerald: {
          DEFAULT: '#3a59d5',
          glow: '#3a59d555',
        },
        amber: {
          DEFAULT: '#f59e0b',
          glow: '#fbbf2433',
        },
        danger: {
          DEFAULT: '#ef4444',
          glow: '#f8717133',
        },
        brand: {
          primary: '#3a59d5',
          secondary: '#5d7aff',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'glow-emerald': '0 0 24px rgba(58, 89, 213, 0.45)',
        'glow-amber': '0 0 24px rgba(245, 158, 11, 0.45)',
        'glow-danger': '0 0 28px rgba(239, 68, 68, 0.55)',
        'glass': '0 8px 32px rgba(0, 0, 0, 0.36)',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'pulse-danger': 'pulseDanger 1.6s ease-in-out infinite',
        'fade-in': 'fadeIn 200ms ease-out',
        'slide-up': 'slideUp 220ms ease-out',
      },
      keyframes: {
        pulseDanger: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(239, 68, 68, 0.55)' },
          '50%': { boxShadow: '0 0 0 8px rgba(239, 68, 68, 0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
