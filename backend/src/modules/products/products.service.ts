import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import {
  buildPaginationMeta,
  toSkipTake,
} from '../../common/utils/pagination.util.js';
import { CatalogCacheService } from '../../infrastructure/cache/catalog-cache.service.js';
import {
  FileStorageService,
  UploadedImage,
} from '../../infrastructure/storage/file-storage.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import {
  PRODUCT_SORT_ORDER,
  ProductStatusFilter,
} from './constants/products.constants.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import {
  AdminProductQueryDto,
  ProductQueryDto,
} from './dto/product-query.dto.js';
import {
  ProductListResponseDto,
  ProductResponseDto,
} from './dto/product-response.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { ProductsRepository } from './products.repository.js';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    private readonly products: ProductsRepository,
    private readonly categories: CategoriesService,
    private readonly cache: CatalogCacheService,
    private readonly storage: FileStorageService,
  ) {}

  findCatalog(query: ProductQueryDto): Promise<ProductListResponseDto> {
    return this.cache.wrap('products:list', query, () =>
      this.findPage(query, { isActive: true }),
    );
  }

  getPublic(id: string): Promise<ProductResponseDto> {
    return this.cache.wrap('products:one', { id }, async () => {
      const product = await this.products.findById(id);
      if (!product?.isActive) throw new NotFoundException('Product not found');
      return ProductResponseDto.from(product);
    });
  }

  findForAdmin(query: AdminProductQueryDto): Promise<ProductListResponseDto> {
    const statusWhere: Record<ProductStatusFilter, Prisma.ProductWhereInput> = {
      [ProductStatusFilter.ACTIVE]: { isActive: true },
      [ProductStatusFilter.ARCHIVED]: { isActive: false },
      [ProductStatusFilter.ALL]: {},
    };
    return this.findPage(query, statusWhere[query.status]);
  }

  async getForAdmin(id: string): Promise<ProductResponseDto> {
    const product = await this.products.findById(id);
    if (!product) throw new NotFoundException('Product not found');
    return ProductResponseDto.from(product);
  }

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    await this.assertCategory(dto.categoryId);
    const product = await this.products.create(dto);
    await this.cache.invalidate();
    this.logger.log(
      { event: 'product.created', productId: product.id },
      'Product created',
    );
    return ProductResponseDto.from(product);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductResponseDto> {
    const existing = await this.getForAdmin(id);
    if (dto.categoryId) await this.assertCategory(dto.categoryId);

    const product = await this.products.update(id, dto);
    if (dto.imageUrl !== undefined && dto.imageUrl !== existing.imageUrl) {
      await this.storage.removeByUrl(existing.imageUrl);
    }
    await this.cache.invalidate();
    this.logger.log(
      { event: 'product.updated', productId: id, fields: Object.keys(dto) },
      'Product updated',
    );
    return ProductResponseDto.from(product);
  }

  async archive(id: string): Promise<void> {
    await this.getForAdmin(id);
    await this.products.update(id, { isActive: false });
    await this.cache.invalidate();
    this.logger.log(
      { event: 'product.archived', productId: id },
      'Product archived',
    );
  }

  async uploadImage(
    id: string,
    file: UploadedImage | undefined,
  ): Promise<ProductResponseDto> {
    const existing = await this.getForAdmin(id);
    const imageUrl = await this.storage.saveImage(file);
    const product = await this.products.update(id, { imageUrl });
    await this.storage.removeByUrl(existing.imageUrl);
    await this.cache.invalidate();
    this.logger.log(
      { event: 'product.image_uploaded', productId: id },
      'Product image uploaded',
    );
    return ProductResponseDto.from(product);
  }

  private async findPage(
    query: ProductQueryDto,
    baseWhere: Prisma.ProductWhereInput,
  ): Promise<ProductListResponseDto> {
    const { page, limit } = query;
    const { skip, take } = toSkipTake(page, limit);
    const { items, total } = await this.products.findPage(
      { ...baseWhere, ...buildCatalogFilter(query) },
      PRODUCT_SORT_ORDER[query.sort],
      skip,
      take,
    );
    return {
      items: items.map((p) => ProductResponseDto.from(p)),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  private async assertCategory(categoryId: string): Promise<void> {
    await this.categories.assertExists(categoryId).catch(() => {
      throw new BadRequestException('Category does not exist');
    });
  }
}

export function buildCatalogFilter(
  query: ProductQueryDto,
): Prisma.ProductWhereInput {
  const { search, categoryId, minPrice, maxPrice, inStock } = query;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new BadRequestException('minPrice must not be greater than maxPrice');
  }
  return {
    ...(search && { name: { contains: search, mode: 'insensitive' } }),
    ...(categoryId && { categoryId }),
    ...((minPrice !== undefined || maxPrice !== undefined) && {
      price: { gte: minPrice, lte: maxPrice },
    }),
    ...(inStock && { stock: { gt: 0 } }),
  };
}
