import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiTags } from '@nestjs/swagger';
import { Role } from '../../../generated/prisma/client.js';
import { CurrentUser, Roles } from '../../../common/decorators/index.js';
import { ErrorResponseDto } from '../../../common/dto/error-response.dto.js';
import type { AuthUser } from '../../../common/types/auth-user.type.js';
import { CheckoutDto } from '../dto/checkout.dto.js';
import { OrderQueryDto } from '../dto/order-query.dto.js';
import {
  OrderListResponseDto,
  OrderResponseDto,
} from '../dto/order-response.dto.js';
import { CancelOrderDto } from '../dto/update-order-status.dto.js';
import { CheckoutService } from '../services/checkout.service.js';
import { OrdersService } from '../services/orders.service.js';

@ApiTags('Orders')
@ApiBearerAuth()
@Roles(Role.CUSTOMER)
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly checkoutService: CheckoutService,
    private readonly ordersService: OrdersService,
  ) {}

  @Post()
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Not enough stock for some items',
  })
  checkout(
    @CurrentUser() user: AuthUser,
    @Body() dto: CheckoutDto,
  ): Promise<OrderResponseDto> {
    return this.checkoutService.checkout(user.id, dto);
  }

  @Get()
  findMine(
    @CurrentUser() user: AuthUser,
    @Query() query: OrderQueryDto,
  ): Promise<OrderListResponseDto> {
    return this.ordersService.findMine(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OrderResponseDto> {
    return this.ordersService.getMine(user.id, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.cancelMine(user.id, id, dto.reason);
  }
}
