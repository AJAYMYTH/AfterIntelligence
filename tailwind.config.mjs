/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: 'var(--color-void)',
        nebula: 'var(--color-nebula)',
        star: 'var(--color-star)',
        pulsar: 'var(--color-pulsar)',
        aurora: 'var(--color-aurora)',
        corona: 'var(--color-corona)',
        supernova: 'var(--color-supernova)',
        dim: 'var(--color-dim)',
        border: 'var(--color-border)',
      },
      backgroundImage: {
        'gradient-cosmos': 'var(--gradient-cosmos)',
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    },
  },
  plugins: [],
};
