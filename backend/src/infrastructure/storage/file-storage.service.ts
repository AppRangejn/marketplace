import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';
import { detectImageType } from './image-signature.util.js';
import {
  createStorageDriver,
  StorageDriver,
  StoredObject,
} from './storage-driver.js';

export interface UploadedImage {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

export const UPLOADS_URL_PREFIX = '/uploads/';
export const UPLOAD_FILE_PATTERN = /^[\w-]{1,100}\.(jpg|png|gif|webp|svg)$/;

export const UPLOAD_CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

@Injectable()
export class FileStorageService implements OnModuleInit {
  private readonly logger = new Logger(FileStorageService.name);
  private readonly driver: StorageDriver;
  private readonly maxSize: number;
  private readonly publicPrefix: string;

  constructor(config: AppConfigService) {
    const storage = config.get('storage');
    this.driver = createStorageDriver(storage);
    this.maxSize = config.get('upload').maxSizeBytes;
    this.publicPrefix = storage.publicUrl
      ? `${storage.publicUrl}/`
      : UPLOADS_URL_PREFIX;
  }

  async onModuleInit(): Promise<void> {
    await this.driver.init();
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
    await this.driver.put(fileName, file.buffer, type.mime);
    return `${this.publicPrefix}${fileName}`;
  }

  read(fileName: string): Promise<StoredObject | null> {
    if (!UPLOAD_FILE_PATTERN.test(fileName)) return Promise.resolve(null);
    return this.driver.get(fileName);
  }

  async removeByUrl(url: string | null | undefined): Promise<void> {
    const fileName = this.ownFileName(url);
    if (!fileName) return;
    await this.driver
      .delete(fileName)
      .catch((err: Error) =>
        this.logger.warn(`Could not remove ${fileName}: ${err.message}`),
      );
  }

  private ownFileName(url: string | null | undefined): string | null {
    const prefix = [this.publicPrefix, UPLOADS_URL_PREFIX].find((p) =>
      url?.startsWith(p),
    );
    const fileName = prefix ? url!.slice(prefix.length) : null;
    return fileName && UPLOAD_FILE_PATTERN.test(fileName) ? fileName : null;
  }
}
