import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        page: 'var(--color-page)', surface: 'var(--color-surface)',
        paper: 'var(--color-page)', ink: 'var(--color-text)', text: 'var(--color-text)',
        muted: 'var(--color-text-secondary)', secondary: 'var(--color-text-secondary)',
        rose: 'var(--color-accent)', accent: 'var(--color-accent)',
        'accent-soft': 'var(--color-accent-soft)', cappuccino: 'var(--color-cappuccino)',
        gold: 'var(--color-gold)', danger: 'var(--color-danger)', border: 'var(--color-border)',
      },
      boxShadow: {
        soft: 'var(--shadow-card)', card: 'var(--shadow-card)', overlay: 'var(--shadow-overlay)',
      },
      maxWidth: { content: 'var(--page-max-width)', reading: 'var(--reading-max-width)' },
    },
  },
  plugins: [],
} satisfies Config
