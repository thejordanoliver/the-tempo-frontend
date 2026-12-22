export function normalizeInstagramHandle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const handle = value.trim().replace(/^@/, "");
  if (handle.length > 30 || !/^[a-z0-9_]+(?:[.][a-z0-9_]+)*$/i.test(handle)) {
    return null;
  }
  return handle.toLowerCase();
}
