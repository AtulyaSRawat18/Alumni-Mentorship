const configuredUrl = String(import.meta.env.VITE_API_URL || '').trim();

if (!configuredUrl) {
  throw new Error('VITE_API_URL must be configured for this environment.');
}

export const API_BASE_URL = configuredUrl.replace(/\/$/, '');
