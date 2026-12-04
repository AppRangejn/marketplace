import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  MAX_CART_ITEM_QUANTITY,
  MAX_MERGE_ITEMS,
} from '../constants/cart.constants.js';
import { CartResponseDto } from './cart-response.dto.js';

export class MergeCartItemDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @Min(1)
  @Max(MAX_CART_ITEM_QUANTITY)
  quantity: number;
}

export class MergeCartDto {
  @IsArray()
  @ArrayMaxSize(MAX_MERGE_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => MergeCartItemDto)
  items: MergeCartItemDto[];
}

export class CartAdjustmentDto {
  productId: string;
  requested: number;
  quantity: number;
  reason: 'unavailable' | 'limited';
}

export class MergeCartResponseDto {
  cart: CartResponseDto;
  adjustments: CartAdjustmentDto[];
}
