import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/index.js';
import { ProductQueryDto } from '../dto/product-query.dto.js';
import {
  ProductListResponseDto,
  ProductResponseDto,
} from '../dto/product-response.dto.js';
import { ProductsService } from '../products.service.js';

@ApiTags('Products')
@Public()
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(@Query() query: ProductQueryDto): Promise<ProductListResponseDto> {
    return this.productsService.findCatalog(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ProductResponseDto> {
    return this.productsService.getPublic(id);
  }
}
