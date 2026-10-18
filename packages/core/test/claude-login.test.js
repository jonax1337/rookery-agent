import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loginOutcome, signInUrlIn, startClaudeLogin } from '../dist/providers/claude-login.js';

// What Claude Code 2.1.302 prints for `claude auth login` in a pty: the URL
// twice, once inside an OSC 8 hyperlink and once as its visible text.
const URL =
  'https://claude.com/cai/oauth/authorize?code=true&client_id=9d1c&response_type=code' +
  '&redirect_uri=https%3A%2F%2Fplatform.claude.com%2Foauth%2Fcode%2Fcallback&state=abc';
const PRINTED =
  '\x1b]0;claude\x07Opening browser to sign in…\r\nIf the browser didn\'t open, visit: ' +
  `\x1b]8;id=1;${URL}\x1b\\${URL}\x1b]8;;\x1b\\\r\nPaste code here if prompted > `;

/** A pty that plays back what the CLI would print, and records what is typed. */
function fakePty({ exitCode }) {
  const typed = [];
  let onData = () => {};
  let onExit = () => {};
  const spawned = [];
  const child = {
    onData: (listener) => { onData = listener; },
    onExit: (listener) => { onExit = listener; },
    write: (data) => {
      typed.push(data);
      onData(exitCode === 0 ? 'Login successful.\r\n' : 'Login failed: Request failed with status code 400\r\n');
      onExit({ exitCode });
    },
    resize: () => {},
    kill: () => {},
  };
  const pty = {
    spawn: (file, args, options) => {
      spawned.push({ file, args, options });
      setImmediate(() => onData(PRINTED));
      return child;
    },
  };
  return { pty, typed, spawned };
}

const binary = { path: 'claude.exe', isShim: false };

test('the sign-in page is found inside the terminal escapes', () => {
  assert.equal(signInUrlIn(PRINTED), URL);
  assert.equal(signInUrlIn('Opening browser to sign in…'), null);
});

test('the outcome is the exit code, worded in the last line the CLI printed', () => {
  assert.deepEqual(loginOutcome(PRINTED + 'Login successful.\r\n', 0), { ok: true, message: 'Login successful.' });
  assert.deepEqual(loginOutcome(PRINTED + 'Login failed: Request failed with status code 400\r\n', 1), {
    ok: false,
    message: 'Login failed: Request failed with status code 400',
  });
  assert.deepEqual(loginOutcome(PRINTED, 1), { ok: false, message: 'Login failed (exit code 1).' });
});

test('a login hands out the page, takes the code and reports success', async () => {
  const { pty, typed, spawned } = fakePty({ exitCode: 0 });
  const login = await startClaudeLogin({ binary, pty });
  assert.equal(await login.url, URL);
  login.submitCode('  the-code#the-state \n');
  assert.deepEqual(await login.result, { ok: true, message: 'Login successful.' });
  assert.deepEqual(typed, ['the-code#the-state\r']);
  assert.deepEqual(spawned[0].args, ['auth', 'login']);
  // The server's desktop must not get a browser window nobody is looking at.
  assert.equal(spawned[0].options.env.BROWSER, 'none');
});

test('a wrong code is reported as a failure', async () => {
  const { pty } = fakePty({ exitCode: 1 });
  const login = await startClaudeLogin({ binary, pty });
  await login.url;
  login.submitCode('wrong');
  const result = await login.result;
  assert.equal(result.ok, false);
  assert.match(result.message, /status code 400/);
});

test('a login nobody finishes gives up', async () => {
  const { pty } = fakePty({ exitCode: 0 });
  const login = await startClaudeLogin({ binary, pty, timeoutMs: 20 });
  assert.deepEqual(await login.result, { ok: false, message: 'The login timed out.' });
});

test('a cancelled login ends without typing anything', async () => {
  const { pty, typed } = fakePty({ exitCode: 0 });
  const login = await startClaudeLogin({ binary, pty });
  login.cancel();
  assert.deepEqual(await login.result, { ok: false, message: 'The login was cancelled.' });
  await assert.rejects(login.url);
  assert.deepEqual(typed, []);
});
