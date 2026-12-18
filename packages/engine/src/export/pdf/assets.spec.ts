import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveAsset } from './assets.js';

describe('resolveAsset', () => {
  let base: string;
  let assets: string;

  beforeAll(async () => {
    base = await mkdtemp(join(tmpdir(), 'engine-assets-'));
    assets = join(base, 'assets');
    await mkdir(join(assets, 'fonts'), { recursive: true });
    await writeFile(join(assets, 'theme.css'), 'body {}');
    await writeFile(join(assets, 'fonts', 'serif font.woff2'), '');
    await writeFile(join(base, 'secret.txt'), 'outside');
    await symlink(join(base, 'secret.txt'), join(assets, 'link.txt'));
  });

  afterAll(() => rm(base, { recursive: true, force: true }));

  it.each([
    ['/theme.css', 'theme.css'],
    ['/fonts/serif%20font.woff2', join('fonts', 'serif font.woff2')],
  ])('resolves %s inside the assets directory', async (urlPath, expected) => {
    const file = await resolveAsset(assets, urlPath);
    expect(file?.endsWith(expected)).toBe(true);
  });

  it.each([
    ['parent directory', '/../secret.txt'],
    ['encoded parent directory', '/%2e%2e/secret.txt'],
    ['symbolic link out of the directory', '/link.txt'],
    ['missing file', '/missing.css'],
    ['the directory itself', '/'],
    ['malformed encoding', '/%E0%A4%A'],
    ['null byte', '/theme.css%00'],
  ])('rejects %s', async (_, urlPath) => {
    expect(await resolveAsset(assets, urlPath)).toBeNull();
  });
});
