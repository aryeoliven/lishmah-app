/**
 * The design language lives in docs/design.md; the values are the CSS variables in
 * src/styles/theme.css. Colors, fonts, text sizes, radii and shadows replace Tailwind's
 * own lists, so a class that is not part of the language simply does not exist.
 *
 * @type {import('tailwindcss').Config}
 */
const size = (name, lineHeight) => [`var(--text-${name})`, { lineHeight }];

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: 'var(--color-white)',
      ink: 'var(--color-ink)',
      'ink-soft': 'var(--color-ink-soft)',
      hint: 'var(--color-hint)',
      blue: 'var(--color-blue)',
      'blue-deep': 'var(--color-blue-deep)',
      gold: 'var(--color-gold)',
      today: 'var(--color-today)',
      red: 'var(--color-red)',
      line: 'var(--color-line)',
      field: 'var(--color-field)',
      off: 'var(--color-off)',
      idle: 'var(--color-idle)',
      sand: 'var(--color-sand)',
      track: 'var(--color-track)',
      scrim: 'var(--color-scrim)',
    },
    fontFamily: {
      ui: ['var(--font-ui)'],
      torah: ['var(--font-torah)'],
    },
    fontWeight: { normal: '400', torah: '900' },
    fontSize: {
      40: size('40', '1.1'),
      30: size('30', '1.15'),
      verse: size('verse', '1.38'),
      'verse-32': size('verse-32', '1.38'),
      'verse-36': size('verse-36', '1.38'),
      24: size('24', '1.2'),
      22: size('22', '1.2'),
      20: size('20', '1.45'),
      onkelos: size('onkelos', '1.5'),
      18: size('18', '1.4'),
      17: size('17', '1.2'),
      16: size('16', '1.4'),
      15: size('15', '1.4'),
      14: size('14', '1.3'),
    },
    lineHeight: { none: '1', tight: '1.15', snug: '1.2', normal: '1.45', loose: '1.5' },
    letterSpacing: { normal: '0' },
    borderRadius: {
      none: '0',
      segment: 'var(--radius-segment)',
      control: 'var(--radius-control)',
      card: 'var(--radius-card)',
      drawer: 'var(--radius-drawer)',
      full: '9999px',
    },
    boxShadow: { none: 'none', soft: 'var(--shadow-soft)' },
    extend: {
      transitionDuration: { DEFAULT: '150ms' },
      transitionTimingFunction: { DEFAULT: 'ease-out', out: 'ease-out', in: 'ease-in' },
    },
  },
  plugins: [],
};
