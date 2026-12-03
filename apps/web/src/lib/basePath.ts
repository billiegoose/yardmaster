export const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

export function appUrl(path: string): string {
  return `${basePath}${path}`;
}

export function appPathname(): string {
  return window.location.pathname.slice(basePath.length) || '/';
}
