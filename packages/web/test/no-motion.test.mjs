import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

/*
 * The design system is static: no animated icons, no hover transitions, no
 * entrance fades. These checks keep it that way.
 *
 * Exempt are the two canvases whose motion *is* the content - the voice orb
 * and the memory cortex - and the loading indicators that say "still working"
 * (`animate-spin`, `animate-pulse`, the streaming `shimmer`).
 */

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const PACKAGE = fileURLToPath(new URL('../package.json', import.meta.url));
const EXEMPT = [/^components[\\/]memory-cortex[\\/]/, /^components[\\/]VoiceOrb\.tsx$/];

const MOTION_IMPORT = /from\s+['"](?:motion(?:\/[^'"]*)?|framer-motion|tw-animate-css|@\/components\/animate-ui[^'"]*)['"]/;
const MOTION_CLASS =
  /(?<![\w-])(?:transition(?!-none\b)(?:-[\w[\]()]+)?(?![\w])|duration-\d+|ease-(?:in|out|in-out|linear|\[)|animate-(?!spin\b|pulse\b|none\b)[a-z]|(?:animate|slide|fade|zoom|blur)-(?:in|out)\b)|(?<![\w])(?:hover|active):(?:-?translate|scale|rotate)/;
// A declaration that moves something; `transition: none` and `animation: none` switch it off.
const MOTION_CSS = /@keyframes\b|\b(?:transition|animation)\s*:(?!\s*none\b)/;

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

const files = sourceFiles(SRC)
  .map((path) => ({ path, rel: relative(SRC, path) }))
  .filter(({ rel }) => !EXEMPT.some((pattern) => pattern.test(rel)));

test('no source file imports a motion library', () => {
  const offenders = files.filter(({ path }) => MOTION_IMPORT.test(readFileSync(path, 'utf8'))).map(({ rel }) => rel);
  assert.deepEqual(offenders, []);
});

test('no class list animates a transition, a hover or an entrance', () => {
  const offenders = files.flatMap(({ path, rel }) =>
    readFileSync(path, 'utf8')
      .split('\n')
      .flatMap((line, index) => {
        // Only string literals carry class lists; an identifier such as
        // dnd-kit's \`transition\` (the drag itself) is not one.
        const literals = line.match(/(["'\`])(?:(?!\1).)*\1/g) ?? [];
        const hit = literals.map((literal) => MOTION_CLASS.exec(literal)).find(Boolean);
        return hit ? [rel + ':' + (index + 1) + ' ' + hit[0]] : [];
      }),
  );
  assert.deepEqual(offenders, []);
});

test('no stylesheet declares a transition or a keyframe animation', () => {
  const offenders = files
    .filter(({ rel }) => rel.endsWith('.css'))
    .flatMap(({ path, rel }) =>
      readFileSync(path, 'utf8')
        .split('\n')
        .flatMap((line, index) => (MOTION_CSS.test(line) ? [rel + ':' + (index + 1)] : [])),
    );
  assert.deepEqual(offenders, []);
});

test('the motion packages are gone from the dependencies', () => {
  const { dependencies = {}, devDependencies = {} } = JSON.parse(readFileSync(PACKAGE, 'utf8'));
  const installed = Object.keys({ ...dependencies, ...devDependencies });
  assert.deepEqual(installed.filter((name) => ['motion', 'framer-motion', 'tw-animate-css'].includes(name)), []);
});

test('the class check catches what it is meant to catch', () => {
  for (const sample of ['transition-colors', 'duration-200', 'hover:scale-105', 'group-hover:scale-110', 'active:scale-95', 'animate-in fade-in', 'ease-out']) {
    assert.match(sample, MOTION_CLASS, sample);
  }
  for (const sample of ['animate-spin', 'motion-safe:animate-pulse', 'transitional', 'transition-none!', 'data-[state=open]:bg-muted']) {
    assert.doesNotMatch(sample, MOTION_CLASS, sample);
  }
  for (const sample of ['transition: color 150ms', '@keyframes pop {', '  animation: spin 1s']) {
    assert.match(sample, MOTION_CSS, sample);
  }
  for (const sample of ['transition: none;', 'animation: none !important;', '--transition-speed: 0']) {
    assert.doesNotMatch(sample, MOTION_CSS, sample);
  }
});
