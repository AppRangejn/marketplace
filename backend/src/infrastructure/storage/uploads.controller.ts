import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { pipeline } from 'node:stream/promises';
import type { Response } from 'express';
import { Public } from '../../common/decorators/index.js';
import {
  FileStorageService,
  UPLOAD_CONTENT_TYPES,
} from './file-storage.service.js';

@ApiExcludeController()
@Public()
@SkipThrottle()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly storage: FileStorageService) {}

  @Get(':file')
  async serve(@Param('file') file: string, @Res() res: Response) {
    const object = await this.storage.read(file);
    if (!object) throw new NotFoundException('File not found');

    res.setHeader(
      'Content-Type',
      UPLOAD_CONTENT_TYPES[file.split('.').pop()!] ??
        'application/octet-stream',
    );
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    );
    if (object.size !== undefined) res.setHeader('Content-Length', object.size);
    pipeline(object.body, res).catch(() => res.destroy());
  }
}
