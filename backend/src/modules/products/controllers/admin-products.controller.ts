import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Role } from '../../../generated/prisma/client.js';
import { Roles } from '../../../common/decorators/index.js';
import type { UploadedImage } from '../../../infrastructure/storage/file-storage.service.js';
import { PRODUCT_IMAGE_FIELD } from '../constants/products.constants.js';
import { CreateProductDto } from '../dto/create-product.dto.js';
import { AdminProductQueryDto } from '../dto/product-query.dto.js';
import {
  ProductListResponseDto,
  ProductResponseDto,
} from '../dto/product-response.dto.js';
import { UpdateProductDto } from '../dto/update-product.dto.js';
import { ProductsService } from '../products.service.js';

const MULTER_MAX_BYTES = 20 * 1024 * 1024;

@ApiTags('Admin / Products')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(
    @Query() query: AdminProductQueryDto,
  ): Promise<ProductListResponseDto> {
    return this.productsService.findForAdmin(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ProductResponseDto> {
    return this.productsService.getForAdmin(id);
  }

  @Post()
  create(@Body() dto: CreateProductDto): Promise<ProductResponseDto> {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<ProductResponseDto> {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.productsService.archive(id);
  }

  @Post(':id/image')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: [PRODUCT_IMAGE_FIELD],
      properties: {
        [PRODUCT_IMAGE_FIELD]: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor(PRODUCT_IMAGE_FIELD, {
      limits: { fileSize: MULTER_MAX_BYTES, files: 1 },
    }),
  )
  uploadImage(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedImage | undefined,
  ): Promise<ProductResponseDto> {
    return this.productsService.uploadImage(id, file);
  }
}
