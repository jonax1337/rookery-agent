import { loadPty, type PtyModule } from './claude-tui.js';
import { quoteForCmd, resolveBinary, type ResolvedBinary } from './process.js';

/**
 * `claude auth login`, driven from somewhere that is not a terminal.
 *
 * The CLI prints the sign-in page, then waits on "Paste code here if
 * prompted >" - but only when both ends are a TTY, so it runs in a pty. The
 * browser it would open lands on the server's desktop, where nobody is when
 * the login is done from a phone; `BROWSER=none` keeps it shut. The code the
 * sign-in page shows afterwards is typed in, and the exit code says whether
 * the new token was stored.
 */

const MINUTE_MS = 60_000;

/** Long enough to sign in on a phone, short enough not to leave a process behind. */
export const LOGIN_TIMEOUT_MS = 10 * MINUTE_MS;

/** How long the CLI gets to print the sign-in page. */
const URL_TIMEOUT_MS = 30_000;

const SIGN_IN_URL = /https:\/\/\S+?\/oauth\/authorize\?[^\s\x07\x1b]+/;
const OSC_SEQUENCE = /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;
const CSI_SEQUENCE = /\x1b\[[0-9;?]*[ -/]*[@-~]/g;
const CODE_PROMPT = /^.*Paste code here if prompted >\s*/;

export interface ClaudeLoginResult {
  ok: boolean;
  /** The CLI's last line, e.g. "Login successful." or "Login failed: …". */
  message: string;
}

export interface ClaudeLogin {
  /** The sign-in page; rejects when the CLI never printed one. */
  url: Promise<string>;
  /** Resolves once the CLI is gone. */
  result: Promise<ClaudeLoginResult>;
  /** Type the code the sign-in page showed. */
  submitCode(code: string): void;
  cancel(): void;
}

export interface ClaudeLoginOptions {
  binary?: ResolvedBinary;
  timeoutMs?: number;
  /** Tests hand in a fake pty here; otherwise the native binding is loaded. */
  pty?: PtyModule;
}

/** The sign-in page in what the CLI printed so far, if it is there yet. */
export function signInUrlIn(output: string): string | null {
  return SIGN_IN_URL.exec(output)?.[0] ?? null;
}

/** What the CLI's exit means, in its own last words. */
export function loginOutcome(output: string, exitCode: number): ClaudeLoginResult {
  const lines = plainText(output).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const last = lines.at(-1)?.replace(CODE_PROMPT, '') ?? '';
  const fallback = exitCode === 0 ? 'Login successful.' : `Login failed (exit code ${exitCode}).`;
  return { ok: exitCode === 0, message: last || fallback };
}

function plainText(output: string): string {
  return output.replace(OSC_SEQUENCE, '').replace(CSI_SEQUENCE, '');
}

export async function startClaudeLogin(options: ClaudeLoginOptions = {}): Promise<ClaudeLogin> {
  const binary = options.binary ?? resolveBinary('claude');
  if (!binary) throw new Error('Claude Code is not installed: `claude` is not on PATH.');
  const pty = options.pty ?? (await loadPty());
  if (!pty) throw new Error('No terminal available on this platform to run `claude auth login` in.');

  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env)) if (value !== undefined) env[name] = value;
  env.BROWSER = 'none';
  const terminal = { name: 'xterm-256color', cols: 200, rows: 40, env };
  const argv = ['auth', 'login'];
  const child = binary.isShim
    ? pty.spawn(env.COMSPEC ?? 'cmd.exe', '/d /s /c ' + quoteForCmd([binary.path, ...argv]), terminal)
    : pty.spawn(binary.path, argv, terminal);

  let output = '';
  let settled = false;
  let resolveUrl: (url: string) => void = () => {};
  let rejectUrl: (error: Error) => void = () => {};
  let finish: (outcome: ClaudeLoginResult) => void = () => {};

  const url = new Promise<string>((resolve, reject) => {
    resolveUrl = resolve;
    rejectUrl = reject;
  });
  // A caller that only waits for the result must not see an unhandled rejection.
  url.catch(() => {});

  const result = new Promise<ClaudeLoginResult>((resolve) => {
    const urlTimer = setTimeout(() => rejectUrl(new Error('Claude Code printed no sign-in page.')), URL_TIMEOUT_MS);
    const giveUp = setTimeout(
      () => finish({ ok: false, message: 'The login timed out.' }),
      options.timeoutMs ?? LOGIN_TIMEOUT_MS,
    );
    finish = (outcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(giveUp);
      clearTimeout(urlTimer);
      rejectUrl(new Error(outcome.message));
      child.kill();
      resolve(outcome);
    };
  });

  child.onData((data) => {
    output += data;
    const found = signInUrlIn(output);
    if (found) resolveUrl(found);
  });
  child.onExit(({ exitCode }) => finish(loginOutcome(output, exitCode)));

  return {
    url,
    result,
    submitCode: (code) => child.write(code.trim() + '\r'),
    cancel: () => finish({ ok: false, message: 'The login was cancelled.' }),
  };
}
