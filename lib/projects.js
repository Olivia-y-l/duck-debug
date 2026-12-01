import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

function validRoot(root) {
  try {
    return typeof root === 'string' && statSync(root).isDirectory();
  } catch {
    return false;
  }
}

export class ProjectStore {
  constructor({ file, now = Date.now } = {}) {
    this.file = file || null;
    this.now = now;
    this.projects = [];
    this.load();
  }

  load() {
    if (!this.file || !existsSync(this.file)) return this;
    try {
      const parsed = JSON.parse(readFileSync(this.file, 'utf8'));
      if (Array.isArray(parsed)) {
        this.projects = parsed.filter(
          (project) =>
            project &&
            typeof project.id === 'string' &&
            typeof project.root === 'string' &&
            validRoot(project.root),
        );
      }
    } catch {
      this.projects = [];
    }
    return this;
  }

  save() {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const temp = `${this.file}.${process.pid}.tmp`;
    writeFileSync(temp, JSON.stringify(this.projects, null, 2), 'utf8');
    renameSync(temp, this.file);
  }

  list() {
    return [...this.projects].sort(
      (a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0),
    );
  }

  get(id) {
    return this.projects.find((project) => project.id === id) || null;
  }

  add(rootInput, nameInput) {
    const root = resolve(rootInput);
    if (!validRoot(root)) throw new Error('invalid_directory');
    const existing = this.projects.find((project) => project.root === root);
    if (existing) {
      existing.lastOpenedAt = this.now();
      this.save();
      return existing;
    }
    const project = {
      id: `p_${randomUUID().slice(0, 8)}`,
      name: (nameInput || basename(root) || 'project').slice(0, 80),
      root,
      createdAt: this.now(),
      lastOpenedAt: this.now(),
    };
    this.projects.push(project);
    this.save();
    return project;
  }

  touch(id) {
    const project = this.get(id);
    if (!project) return null;
    project.lastOpenedAt = this.now();
    this.save();
    return project;
  }

  remove(id) {
    const before = this.projects.length;
    this.projects = this.projects.filter((project) => project.id !== id);
    if (this.projects.length !== before) this.save();
    return this.projects.length !== before;
  }
}
