/**
 * Rookery terminal palette.
 *
 * Colour is a progressive enhancement: `NO_COLOR`, `TERM=dumb` and any
 * non-TTY stdout (pipes, CI, `| jq`) all fall back to plain text so the
 * output stays machine-readable.
 */

import chalk from 'chalk';

/** Riso colors, matching branding/colors.json. Terminals cannot import CSS. */
export const BRAND = {
  paper: '#F3EBDD',
  ink: '#1E2340',
  blue: '#3255A4',
  sun: '#F2C14E',
  teal: '#5FA8A0',
} as const;

/**
 * Prompts, headings and the assistant identity. Sunflower rather than the
 * federal blue: the blue sinks into a dark terminal, the yellow is the app
 * icon's own colour and reads on every dark scheme.
 */
export const ACCENT = BRAND.sun;

function detectColor(): boolean {
  const env = process.env;
  // https://no-color.org - any non-empty value disables colour.
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') return false;
  if (env.FORCE_COLOR !== undefined && env.FORCE_COLOR !== '0') return true;
  if (env.TERM === 'dumb') return false;
  return Boolean(process.stdout.isTTY);
}

/** True when it is safe to emit ANSI escapes on stdout. */
export const colorEnabled: boolean = detectColor();

/** True when stdout is an interactive terminal (spinners, cursor tricks). */
export const isTty: boolean = Boolean(process.stdout.isTTY) && process.env.TERM !== 'dumb';

if (!colorEnabled) {
  chalk.level = 0;
} else if (chalk.level === 0) {
  // FORCE_COLOR on a pipe: chalk would otherwise stay at level 0.
  chalk.level = 1;
}

type Paint = (text: string) => string;

const id: Paint = (text) => text;

/** Every colour the CLI is allowed to use, in one place. */
export const theme = {
  /** Sunflower - prompts, headings, the assistant's own identity. */
  accent: colorEnabled ? (text: string) => chalk.hex(ACCENT)(text) : id,
  accentBold: colorEnabled ? (text: string) => chalk.hex(ACCENT).bold(text) : id,
  /** Paper for primary body text on dark terminals. */
  frost: colorEnabled ? (text: string) => chalk.hex(BRAND.paper)(text) : id,
  bold: colorEnabled ? (text: string) => chalk.bold(text) : id,
  dim: colorEnabled ? (text: string) => chalk.dim(text) : id,
  gray: colorEnabled ? (text: string) => chalk.gray(text) : id,
  red: colorEnabled ? (text: string) => chalk.red(text) : id,
  green: colorEnabled ? (text: string) => chalk.green(text) : id,
  yellow: colorEnabled ? (text: string) => chalk.yellow(text) : id,
  cyan: colorEnabled ? (text: string) => chalk.cyan(text) : id,
  underline: colorEnabled ? (text: string) => chalk.underline(text) : id,
} satisfies Record<string, Paint>;

/** Glyphs, with ASCII fallbacks for terminals that cannot render them. */
const ASCII = process.env.ROOKERY_ASCII === '1';

export const glyph = {
  prompt: ASCII ? '>' : '›', // ›
  tool: ASCII ? '*' : '⏺', // ⏺
  memory: ASCII ? '~' : '⟲', // ⟲
  status: ASCII ? '-' : '‹', // ‹
  ok: ASCII ? 'OK' : '✓', // ✓
  fail: ASCII ? 'X' : '✗', // ✗
  warn: ASCII ? '!' : '⚠', // ⚠
  bullet: ASCII ? '-' : '•', // •
  thinking: ASCII ? '|' : '│', // │
  dot: ASCII ? '.' : '·', // ·
  /** An agent working an assignment. */
  agent: ASCII ? '>' : '▸', // ▸
  /** A message between an agent, its manager and the assistant. */
  message: ASCII ? '@' : '✉', // ✉
  /** An entry on the company board. */
  task: ASCII ? '[]' : '☐', // ☐
} as const;
