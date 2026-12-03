import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Role } from '../../generated/prisma/client.js';
import { Roles } from '../../common/decorators/index.js';
import { DateRangeQueryDto } from '../../common/dto/date-range-query.dto.js';
import { AnalyticsService } from './analytics.service.js';
import { TopProductsQueryDto } from './dto/analytics-query.dto.js';
import {
  SalesByDayDto,
  SalesSummaryDto,
  TopProductDto,
} from './dto/analytics-response.dto.js';

@ApiTags('Admin / Analytics')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('summary')
  summary(@Query() query: DateRangeQueryDto): Promise<SalesSummaryDto> {
    return this.analyticsService.summary(query);
  }

  @Get('top-products')
  topProducts(@Query() query: TopProductsQueryDto): Promise<TopProductDto[]> {
    return this.analyticsService.topProducts(query);
  }

  @Get('sales-by-day')
  salesByDay(@Query() query: DateRangeQueryDto): Promise<SalesByDayDto> {
    return this.analyticsService.salesByDay(query);
  }

  @Get('export')
  @ApiProduces('text/csv')
  async export(
    @Query() query: DateRangeQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    const report = await this.analyticsService.exportCsv(query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${report.fileName}"`,
    );
    return report.content;
  }
}
