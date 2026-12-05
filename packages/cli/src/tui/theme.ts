/**
 * Palette, glyphs and typography for the Ink TUI.
 *
 * Ink takes colours as plain strings and hands them to chalk itself, so this
 * module deliberately exports raw values instead of the pre-painted functions
 * `src/ui/theme.ts` exposes for the line-based renderer. The brand hexes are
 * the single source of truth and are imported from there so the two
 * front-ends can never drift apart.
 *
 * Everything visual the TUI does is named here: the semantic colour roles, the
 * glyph set (with an ASCII fallback for terminals that cannot draw it) and the
 * few layout constants - gutter width, gauge width - that keep the columns of
 * the transcript lined up with the columns of the status bar.
 */

import { ACCENT, BRAND, glyph as baseGlyph } from '../ui/theme.js';

/** Terminals that cannot draw box and block characters opt out with this env var. */
export const ASCII = process.env.ROOKERY_ASCII === '1';

/** Riso accents and a paper-to-ink neutral ramp; status and syntax keep semantic colors. */
export const ui = {
  /** Sunflower: the prompt, headings, the assistant's own identity. */
  accent: ACCENT,
  /** Teal, for the one thing on screen that should catch the eye. */
  accentSoft: BRAND.teal,
  /** Paper: body text. */
  frost: BRAND.paper,
  /** Secondary text: metadata, tool arguments, timings. */
  muted: '#B9B4AB',
  /** Chrome: borders, rules, separators. Never carries information alone. */
  faint: '#5C6283',
  /** Health and syntax colors stay distinct from brand accents. */
  ok: '#00BC7D',
  warn: '#E9C88F',
  danger: '#FF6467',
  /** Providers, models, links, inline code. The app's graph blue. */
  info: '#5B9DFF',
  /** Agents of the company, in the assignments view and direct chats. */
  agent: '#A98BFF',
} as const;

/** Braille spinner, same frames the line-based spinner uses. */
export const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'] as const;

/** Slower, heavier spinner for a single running tool call. */
const PULSE_FRAMES = ASCII
  ? (['-', '\\', '|', '/'] as const)
  : (['◐', '◓', '◑', '◒'] as const);

/** The pulse glyph for an animation tick. */
export function pulseFrame(frame: number): string {
  return PULSE_FRAMES[frame % PULSE_FRAMES.length] ?? glyph.dot;
}

/** Cursor block shown while the assistant is still typing. */
export const STREAM_CURSOR = '▋';

/**
 * Glyphs. The base set is shared with the line-based renderer; the TUI adds
 * the few it needs for gutters, gauges and tool results.
 */
export const glyph = {
  ...baseGlyph,
  /** The prompt caret, in the input box and in front of a user turn. */
  prompt: ASCII ? '>' : '❯',
  /** Left gutter bar of a quote, a code block or the assistant's answer. */
  bar: ASCII ? '|' : '▌',
  /** Hangs a result line under the tool call it belongs to. */
  branch: ASCII ? '\\_' : '⎿',
  /** Filled and empty cell of the context gauge. */
  gaugeOn: ASCII ? '#' : '█',
  gaugeOff: ASCII ? '-' : '░',
  /** Separates two segments of the status bar. */
  sep: ASCII ? '|' : '│',
  /** Horizontal rule. */
  rule: ASCII ? '-' : '─',
  /** Tokens in and out, in the usage readout. */
  up: ASCII ? '^' : '↑',
  down: ASCII ? 'v' : '↓',
  /** Unchecked and checked task-list item. */
  boxOff: ASCII ? '[ ]' : '☐',
  boxOn: ASCII ? '[x]' : '☑',
} as const;

/**
 * Width of the left gutter every transcript block hangs off.
 *
 * The marker sits in column 0 and the content starts here, so a user turn, a
 * tool call and an answer all share one vertical text edge. Changing this
 * moves all three together, which is the point.
 */
export const GUTTER = 2;

/** Cells in the context gauge. */
const GAUGE_WIDTH = 10;

/** Assignment status -> glyph, for the live view. */
export const ASSIGNMENT_MARK = {
  pending: glyph.dot,
  running: SPINNER_FRAMES[0],
  done: glyph.ok,
  failed: glyph.fail,
  cancelled: glyph.warn,
} as const;

export const ASSIGNMENT_COLOR = {
  pending: ui.muted,
  running: ui.accent,
  done: ui.ok,
  failed: ui.danger,
  cancelled: ui.warn,
} as const;

/**
 * A horizontal gauge, e.g. `████░░░░░░`.
 *
 * `fraction` is clamped, so a provider that reports more context used than the
 * window holds draws a full bar instead of overflowing the layout.
 */
export function gauge(fraction: number): string {
  const filled = Math.round(Math.max(0, Math.min(1, fraction)) * GAUGE_WIDTH);
  return glyph.gaugeOn.repeat(filled) + glyph.gaugeOff.repeat(GAUGE_WIDTH - filled);
}

/** Context fraction from which the gauge warns, and from which it turns red. */
const GAUGE_WARN_FROM = 0.66;
const GAUGE_DANGER_FROM = 0.9;

/** Calm under two thirds, warning past it, red when the window is nearly full. */
export function gaugeColor(fraction: number): string {
  if (fraction >= GAUGE_DANGER_FROM) return ui.danger;
  if (fraction >= GAUGE_WARN_FROM) return ui.warn;
  return ui.ok;
}
