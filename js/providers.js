export const PROVIDERS = {
  deepseek: {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-chat',
    keyHint: '粘贴 Key，或留空使用服务端配置',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    keyHint: '粘贴 Key，或留空使用服务端配置',
  },
  ollama: {
    label: 'Ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen2.5-coder:7b',
    keyHint: '本地通常留空',
  },
  custom: {
    label: '自定义',
    baseUrl: '',
    model: '',
    keyHint: '粘贴 Key，本地网关可留空',
  },
};

export const PROVIDER_IDS = Object.keys(PROVIDERS);

export function providerFromUrl(baseUrl = '') {
  if (!baseUrl) return 'custom';
  if (baseUrl.includes('deepseek')) return 'deepseek';
  if (baseUrl.includes('openai.com')) return 'openai';
  if (baseUrl.includes('11434') || baseUrl.includes('ollama')) return 'ollama';
  return 'custom';
}
