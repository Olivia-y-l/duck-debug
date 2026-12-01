const PATTERNS = [
  { name: 'openai-key', re: /\bsk-[A-Za-z0-9_-]{16,}\b/g },
  { name: 'github-token', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { name: 'aws-key', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'bearer', re: /\bBearer\s+[A-Za-z0-9._~+/-]{12,}=*/gi },
  {
    name: 'named-secret',
    re: /\b(api[_-]?key|access[_-]?token|auth[_-]?token|token|secret|password|passwd|pwd)\b\s*[:=]\s*["']?([^\s"',;]{8,})/gi,
  },
  {
    name: 'connection-string',
    re: /\b([a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:)([^\s@/]{6,})(@)/gi,
  },
];

/**
 * Replaces credentials before anything is sent to a model. The local chat
 * still shows the original text; only the outbound copy is redacted.
 */
export function redactSecrets(input) {
  let text = String(input ?? '');
  let count = 0;

  for (const pattern of PATTERNS) {
    text = text.replace(pattern.re, (...args) => {
      const match = args[0];
      if (pattern.name === 'named-secret') {
        const groups = args.slice(1, -2);
        const prefix = groups[0];
        const value = groups[1];
        if (!value || value.startsWith('[REDACTED]')) return match;
        count += 1;
        return match.replace(value, '[REDACTED]');
      }
      if (pattern.name === 'connection-string') {
        const [whole, prefix, secret, at] = args;
        if (!secret || secret.startsWith('[REDACTED]')) return whole;
        count += 1;
        return `${prefix}[REDACTED]${at}`;
      }
      if (match.includes('[REDACTED]')) return match;
      count += 1;
      return '[REDACTED]';
    });
  }

  return { text, count };
}

export function redactMany(items) {
  let count = 0;
  const redacted = items.map((item) => {
    if (typeof item === 'string') {
      const result = redactSecrets(item);
      count += result.count;
      return result.text;
    }
    const result = redactSecrets(item?.content ?? item?.text ?? '');
    count += result.count;
    return { ...item, content: result.text };
  });
  return { items: redacted, count };
}
