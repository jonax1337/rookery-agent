import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

/**
 * Agents wear one of the crew portraits the brand kit cuts into
 * `public/illustrations/agents`. The pick is a hash of the agent id, so it has
 * to be stable, has to reach every portrait, and every name it can return has
 * to exist as a file - otherwise an agent silently falls back to its initial.
 */
const source = readFileSync(new URL('../src/lib/agent-portrait.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { AGENT_PORTRAITS, portraitFor, portraitUrl } = await import('data:text/javascript,' + encodeURIComponent(outputText));

test('an agent keeps the same portrait every time', () => {
  const id = '6f1c2b0e-3d44-4c55-9a8e-1b2c3d4e5f60';
  assert.equal(portraitFor(id), portraitFor(id));
});

test('a crew of agents spreads over every portrait', () => {
  const seen = new Set(Array.from({ length: 200 }, (_, index) => portraitFor('agent-' + index)));
  assert.deepEqual([...seen].sort(), [...AGENT_PORTRAITS].sort());
});

test('every portrait the app can pick ships in public/illustrations/agents', () => {
  for (const name of AGENT_PORTRAITS) {
    assert.ok(existsSync(new URL('../public/illustrations/agents/' + name + '.webp', import.meta.url)), name);
  }
  assert.match(portraitUrl('x'), /^\/illustrations\/agents\/[a-z]+\.webp$/);
});
