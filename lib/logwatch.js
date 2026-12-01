import { existsSync, statSync, openSync, readSync, closeSync } from 'node:fs';

const ERROR_PATTERN = /(error|exception|failed|failure|traceback|panic|fatal|unhandled)/i;

export class LogWatcher {
  constructor({ file, onEvent, intervalMs = 1500, fromStart = false } = {}) {
    this.file = file;
    this.onEvent = onEvent;
    this.intervalMs = Math.max(300, intervalMs);
    this.fromStart = fromStart;
    this.position = 0;
    this.timer = null;
    this.pending = '';
  }

  start() {
    if (this.timer) return this;
    try {
      const size = statSync(this.file).size;
      this.position = this.fromStart ? 0 : size;
    } catch {
      this.position = 0;
    }
    this.poll();
    this.timer = setInterval(() => this.poll(), this.intervalMs);
    return this;
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    return this;
  }

  poll() {
    if (!existsSync(this.file)) return;
    let size;
    try {
      size = statSync(this.file).size;
    } catch {
      return;
    }
    if (size < this.position) this.position = 0;
    if (size === this.position) return;

    const length = size - this.position;
    const buffer = Buffer.alloc(length);
    let fd;
    try {
      fd = openSync(this.file, 'r');
      readSync(fd, buffer, 0, length, this.position);
      this.position = size;
    } catch {
      return;
    } finally {
      if (fd !== undefined) closeSync(fd);
    }

    this.pending += buffer.toString('utf8');
    const lines = this.pending.split(/\r?\n/);
    this.pending = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim() || !ERROR_PATTERN.test(line)) continue;
      this.onEvent?.({ type: 'error', message: line.trim().slice(0, 500), at: Date.now() });
    }
  }
}
