import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '../../../generated/prisma/client.js';
import { CurrentUser, Roles } from '../../../common/decorators/index.js';
import type { AuthUser } from '../../../common/types/auth-user.type.js';
import { AdminOrderQueryDto } from '../dto/order-query.dto.js';
import {
  OrderListResponseDto,
  OrderResponseDto,
} from '../dto/order-response.dto.js';
import { UpdateOrderStatusDto } from '../dto/update-order-status.dto.js';
import { OrdersService } from '../services/orders.service.js';

@ApiTags('Admin / Orders')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findAll(@Query() query: AdminOrderQueryDto): Promise<OrderListResponseDto> {
    return this.ordersService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponseDto> {
    return this.ordersService.getById(id);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.updateStatus(admin.id, id, dto);
  }
}
