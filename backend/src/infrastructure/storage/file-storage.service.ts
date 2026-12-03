import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';
import { detectImageType } from './image-signature.util.js';

export interface UploadedImage {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

export const UPLOADS_URL_PREFIX = '/uploads/';

@Injectable()
export class FileStorageService implements OnModuleInit {
  private readonly logger = new Logger(FileStorageService.name);
  private readonly dir: string;
  private readonly maxSize: number;

  constructor(config: AppConfigService) {
    this.dir = resolve(config.get('upload').dir);
    this.maxSize = config.get('upload').maxSizeBytes;
  }

  async onModuleInit(): Promise<void> {
    await mkdir(this.dir, { recursive: true });
  }

  get directory(): string {
    return this.dir;
  }

  async saveImage(file: UploadedImage | undefined): Promise<string> {
    if (!file)
      throw new BadRequestException('Image file is required (field "image")');
    if (file.size > this.maxSize) {
      throw new BadRequestException(
        `Image must be at most ${this.maxSize} bytes`,
      );
    }
    const type = detectImageType(file.buffer);
    if (!type)
      throw new BadRequestException(
        'Only JPEG, PNG, WEBP or GIF images are allowed',
      );

    const fileName = `${randomUUID()}.${type.extension}`;
    await writeFile(join(this.dir, fileName), file.buffer);
    return `${UPLOADS_URL_PREFIX}${fileName}`;
  }

  async removeByUrl(url: string | null | undefined): Promise<void> {
    if (!url?.startsWith(UPLOADS_URL_PREFIX)) return;
    const fileName = basename(url);
    await unlink(join(this.dir, fileName)).catch((err: Error) =>
      this.logger.warn(`Could not remove ${fileName}: ${err.message}`),
    );
  }
}
