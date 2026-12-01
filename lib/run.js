import { spawn } from 'node:child_process';

export function runProjectCommand(
  root,
  command,
  { timeoutMs = 120_000, maxOutput = 120_000 } = {},
) {
  return new Promise((resolve) => {
    if (typeof command !== 'string' || !command.trim()) {
      resolve({ code: 1, output: 'empty command', failed: true, durationMs: 0 });
      return;
    }

    const started = Date.now();
    let output = '';
    let timedOut = false;
    let settled = false;

    const append = (chunk) => {
      if (output.length >= maxOutput) return;
      output += chunk.toString('utf8').slice(0, maxOutput - output.length);
    };

    let child;
    try {
      child = spawn(command, {
        cwd: root,
        shell: true,
        windowsHide: true,
        env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' },
      });
    } catch (error) {
      resolve({ code: 1, output: String(error.message || error), failed: true, durationMs: 0 });
      return;
    }

    const finish = (code, extra = {}) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        code: timedOut ? 124 : code,
        output: output.trim(),
        failed: timedOut || code !== 0,
        timedOut,
        durationMs: Date.now() - started,
        ...extra,
      });
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
      setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // already gone
        }
      }, 1500);
    }, Math.max(1000, timeoutMs));

    child.stdout?.on('data', append);
    child.stderr?.on('data', append);
    child.on('error', (error) => finish(1, { output: String(error.message || error) }));
    child.on('close', (code) => finish(code ?? 1));
  });
}
