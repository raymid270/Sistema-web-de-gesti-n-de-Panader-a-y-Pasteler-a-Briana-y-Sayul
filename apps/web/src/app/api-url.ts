export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL ?? '';
  if (
    typeof window !== 'undefined' &&
    window.location.hostname &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)
  ) {
    return '';
  }
  return configured;
}
