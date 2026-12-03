/** Normalize a URL path prefix, with the empty string representing the site root. */
export function normalizeBasePath(value: string | undefined): string {
  const basePath = value?.trim().replace(/\/$/, '') ?? '';
  if (basePath && !/^(?:\/[\w~-][\w.~-]*)+$/.test(basePath)) {
    throw new Error('YARDMASTER_BASE_PATH must be a URL path such as /yard or /tools/yard.');
  }
  return basePath;
}
