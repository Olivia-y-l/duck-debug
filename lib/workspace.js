import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.nuxt',
  'coverage',
  'vendor',
  '.venv',
  'venv',
  '__pycache__',
  '.idea',
  '.vscode',
]);

const IGNORED_FILES = new Set(['.env', '.env.local', '.env.production', '.DS_Store', 'Thumbs.db']);
const MAX_FILE_BYTES = 200_000;

export function isInside(root, candidate) {
  const rel = relative(resolve(root), resolve(candidate));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

export function safeProjectPath(root, relPath) {
  if (typeof relPath !== 'string' || relPath.includes('\0')) return null;
  const candidate = resolve(root, relPath);
  if (!isInside(root, candidate)) return null;
  return candidate;
}

export function listTree(root, { depth = 2, maxFiles = 400 } = {}) {
  let count = 0;
  const walk = (dir, level) => {
    if (level > depth || count >= maxFiles) return [];
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return [];
    }
    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    const nodes = [];
    for (const entry of entries) {
      if (count >= maxFiles) break;
      if (entry.name.startsWith('.') && entry.name !== '.env.example') {
        if (IGNORED_DIRS.has(entry.name) || IGNORED_FILES.has(entry.name)) continue;
      }
      if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) continue;
      if (entry.isFile() && IGNORED_FILES.has(entry.name)) continue;
      const full = join(dir, entry.name);
      const rel = relative(root, full).split(sep).join('/');
      if (entry.isDirectory()) {
        nodes.push({ name: entry.name, path: rel, type: 'dir', children: walk(full, level + 1) });
      } else if (entry.isFile()) {
        count += 1;
        nodes.push({ name: entry.name, path: rel, type: 'file' });
      }
    }
    return nodes;
  };
  return walk(root, 0);
}

export function readProjectFile(root, relPath) {
  const full = safeProjectPath(root, relPath);
  if (!full || !existsSync(full)) throw new Error('file_not_found');
  const stat = statSync(full);
  if (!stat.isFile()) throw new Error('not_a_file');
  if (stat.size > MAX_FILE_BYTES) throw new Error('file_too_large');
  const buffer = readFileSync(full);
  if (buffer.indexOf(0) !== -1) throw new Error('binary_file');
  return { path: relPath, size: stat.size, content: buffer.toString('utf8') };
}

export function createProjectFile(root, relPath, content = '') {
  const full = safeProjectPath(root, relPath);
  if (!full) throw new Error('invalid_path');
  if (existsSync(full)) throw new Error('file_exists');
  if (typeof content !== 'string' || content.length > MAX_FILE_BYTES) {
    throw new Error('invalid_content');
  }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, { encoding: 'utf8', flag: 'wx' });
  return { path: relPath, size: Buffer.byteLength(content) };
}

export function gitInfo(root) {
  const run = (args) =>
    execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).trim();
  try {
    const branch = run(['rev-parse', '--abbrev-ref', 'HEAD']);
    const status = run(['status', '--porcelain']);
    const last = run(['log', '-1', '--pretty=%h%x1f%s%x1f%at']);
    const [hash, subject, timestamp] = last.split('\x1f');
    return {
      branch,
      dirty: status.length > 0,
      changedFiles: status ? status.split('\n').filter(Boolean).length : 0,
      lastCommit: { hash, subject, timestamp: Number(timestamp) * 1000 },
    };
  } catch {
    return { git: false };
  }
}

export function projectLogPath(root, input) {
  if (!input) return null;
  const full = isAbsolute(input) ? resolve(input) : resolve(root, input);
  if (!isInside(root, full)) return null;
  if (!existsSync(full)) return null;
  return full;
}
