import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { slugify } from '../../common/utils/slug.util.js';
import { CatalogCacheService } from '../../infrastructure/cache/catalog-cache.service.js';
import { FileStorageService } from '../../infrastructure/storage/file-storage.service.js';
import { CategoriesRepository } from './categories.repository.js';
import { CategoryResponseDto } from './dto/category-response.dto.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    private readonly categories: CategoriesRepository,
    private readonly cache: CatalogCacheService,
    private readonly storage: FileStorageService,
  ) {}

  findAll(): Promise<CategoryResponseDto[]> {
    return this.cache.wrap('categories', {}, async () =>
      (await this.categories.findAll()).map((c) => CategoryResponseDto.from(c)),
    );
  }

  async findById(id: string): Promise<CategoryResponseDto> {
    const category = await this.categories.findById(id);
    if (!category) throw new NotFoundException('Category not found');
    return CategoryResponseDto.from(category);
  }

  async assertExists(id: string): Promise<void> {
    if (!(await this.categories.exists(id)))
      throw new NotFoundException('Category not found');
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    const category = await this.withUniqueCheck(() =>
      this.categories.create({ ...dto, slug: dto.slug ?? slugify(dto.name) }),
    );
    await this.cache.invalidate();
    this.logger.log(
      { event: 'category.created', categoryId: category.id },
      'Category created',
    );
    return CategoryResponseDto.from(category);
  }

  async update(
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    await this.assertExists(id);
    const data =
      dto.name && !dto.slug ? { ...dto, slug: slugify(dto.name) } : dto;
    const category = await this.withUniqueCheck(() =>
      this.categories.update(id, data),
    );
    await this.cache.invalidate();
    this.logger.log(
      { event: 'category.updated', categoryId: id },
      'Category updated',
    );
    return CategoryResponseDto.from(category);
  }

  async remove(id: string): Promise<void> {
    await this.assertExists(id);
    const result = await this.categories.deleteWithArchivedProducts(id);
    if (!result.deleted) {
      throw new ConflictException({
        message: result.activeCount
          ? 'Category has active products, move or archive them first'
          : 'Category has archived products with orders, move them to another category first',
        details: {
          activeCount: result.activeCount,
          archivedWithOrders: result.archivedWithOrders,
        },
      });
    }
    await Promise.all(
      result.removedImageUrls.map((url) => this.storage.removeByUrl(url)),
    );
    await this.cache.invalidate();
    this.logger.log(
      { event: 'category.deleted', categoryId: id },
      'Category deleted',
    );
  }

  private async withUniqueCheck<T>(op: () => Promise<T>): Promise<T> {
    try {
      return await op();
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException(
          'Category with this name or slug already exists',
        );
      }
      throw err;
    }
  }
}
