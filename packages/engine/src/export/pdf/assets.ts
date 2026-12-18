import { realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';

/**
 * Maps a URL path requested by the PDF page to a file inside `assetsDir`.
 * Returns null for anything that would resolve outside it, including through
 * symbolic links, so the renderer can read only the build's own assets.
 */
export async function resolveAsset(
  assetsDir: string,
  urlPath: string,
): Promise<string | null> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;

  const root = await realpath(assetsDir);
  let file: string;
  try {
    file = await realpath(resolve(root, `.${decoded}`));
  } catch {
    return null;
  }
  const path = relative(root, file);
  if (path === '' || path.startsWith('..') || isAbsolute(path)) return null;
  return file;
}
