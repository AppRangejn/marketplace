import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiHeader,
  ApiTags,
} from '@nestjs/swagger';
import {
  IDEMPOTENCY_KEY_HEADER,
  IDEMPOTENCY_KEY_PATTERN,
} from '../constants/orders.constants.js';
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
  @ApiHeader({
    name: IDEMPOTENCY_KEY_HEADER,
    required: false,
    description:
      'Unique key per checkout attempt (8-64 chars: letters, digits, "-", "_"). A retry with the same key returns the already created order instead of creating a second one.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Not enough stock for some items',
  })
  checkout(
    @CurrentUser() user: AuthUser,
    @Body() dto: CheckoutDto,
    @Headers(IDEMPOTENCY_KEY_HEADER) idempotencyKey?: string,
  ): Promise<OrderResponseDto> {
    if (
      idempotencyKey !== undefined &&
      !IDEMPOTENCY_KEY_PATTERN.test(idempotencyKey)
    ) {
      throw new BadRequestException(
        `${IDEMPOTENCY_KEY_HEADER} must be 8-64 characters: letters, digits, "-" or "_"`,
      );
    }
    return this.checkoutService.checkout(user.id, dto, idempotencyKey);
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
