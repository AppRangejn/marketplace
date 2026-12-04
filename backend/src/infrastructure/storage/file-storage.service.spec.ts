import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { text } from 'node:stream/consumers';
import { FileStorageService } from './file-storage.service.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);

describe('FileStorageService (local driver)', () => {
  let dir: string;
  let storage: FileStorageService;

  const create = (publicUrl?: string) => {
    const config = {
      get: (key: string) =>
        key === 'storage'
          ? { driver: 'local', localDir: dir, s3: {}, publicUrl }
          : { maxSizeBytes: 1024 },
    };
    return new FileStorageService(config as never);
  };

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'uploads-'));
    storage = create();
    await storage.onModuleInit();
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('stores an image under a random name and reads it back', async () => {
    const url = await storage.saveImage({
      buffer: PNG,
      size: PNG.length,
      mimetype: 'image/png',
    });
    expect(url).toMatch(/^\/uploads\/[\w-]+\.png$/);

    const object = await storage.read(url.slice('/uploads/'.length));
    expect(object?.size).toBe(PNG.length);
    await text(object!.body);
  });

  it('rejects files that are not images regardless of the declared type', async () => {
    const fake = Buffer.from('<script>alert(1)</script>');
    await expect(
      storage.saveImage({
        buffer: fake,
        size: fake.length,
        mimetype: 'image/png',
      }),
    ).rejects.toThrow('Only JPEG');
  });

  it('never resolves paths outside the storage', async () => {
    await expect(storage.read('../package.json')).resolves.toBeNull();
    await expect(storage.read('missing.png')).resolves.toBeNull();
  });

  it('removes only its own files', async () => {
    const url = await storage.saveImage({
      buffer: PNG,
      size: PNG.length,
      mimetype: 'image/png',
    });
    await storage.removeByUrl('https://example.com/uploads/x.png');
    await storage.removeByUrl('/uploads/../secret.png');
    expect(await readdir(dir)).toHaveLength(1);
    await storage.removeByUrl(url);
    expect(await readdir(dir)).toHaveLength(0);
  });

  it('builds public URLs from S3_PUBLIC_URL when it is set', async () => {
    const cdn = create('https://cdn.example.com/images');
    const url = await cdn.saveImage({
      buffer: PNG,
      size: PNG.length,
      mimetype: 'image/png',
    });
    expect(url).toMatch(/^https:\/\/cdn\.example\.com\/images\/[\w-]+\.png$/);
    await cdn.removeByUrl(url);
    expect(await readdir(dir)).toHaveLength(0);
  });
});
