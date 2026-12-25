const DEFAULT_API_BASE = 'https://ziv-bot.onrender.com';

export const API_BASE_URL: string = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || DEFAULT_API_BASE
).replace(/\/$/, '');
