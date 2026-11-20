/** @type {import('tailwindcss').Config} */
// Improvazilla EMAIL Tailwind config. Separate from ../static/tailwind.config.js on purpose:
// email clients cannot read CSS variables, so every colour here is a literal hex copied from
// static/css/tokens.css (day/Marquee values). When tokens.css changes, update the hexes below
// in the same step, then run email/build.sh. Preflight and the opacity/var-based plugins are off
// so the output has no `var(--tw-*)` that mail clients would drop.
module.exports = {
  content: ['./email/templates/**/*.html'],
  corePlugins: {
    preflight: false,
    backgroundOpacity: false, textOpacity: false, borderOpacity: false,
  },
  theme: {
    colors: {
      transparent: 'transparent',
      'im-surface-100': '#F4DFA0',
      'im-surface-200': '#FBF0D2',
      'im-surface-300': '#EAD08A',
      'im-ink-900': '#1B1511',
      'im-ink-700': '#3A2E22',
      'im-ink-500': '#6B5A42',
      'im-red-600': '#BE2A1E',
      'im-red-700': '#8F1D14',
      'im-gold-500': '#E8A724',
      'im-gold-300': '#F2C869',
      'im-teal-600': '#2E7D6B',
    },
    fontFamily: {
      display: ["Anton", "Impact", "'Arial Narrow'", 'sans-serif'],
      mono: ["'JetBrains Mono'", "'Courier New'", 'monospace'],
      sans: ["Mulish", "'Helvetica Neue'", 'Arial', 'sans-serif'],
    },
    // px, not rem: many mail clients mishandle rem.
    spacing: { 0: '0', 1: '4px', 2: '8px', 3: '12px', 4: '16px', 5: '20px', 6: '24px', 7: '28px', 8: '32px' },
    fontSize: {
      xs: ['12px', '16px'], base: ['16px', '24px'], lg: ['18px', '28px'], xl: ['20px', '28px'],
      '3xl': ['30px', '36px'], '5xl': ['48px', '1'],
    },
    borderRadius: { none: '0', md: '6px' },
    extend: {
      maxWidth: { email: '540px' },
    },
  },
};
