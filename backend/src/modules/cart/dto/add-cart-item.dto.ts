import { IsInt, IsUUID, Max, Min } from 'class-validator';
import { MAX_CART_ITEM_QUANTITY } from '../constants/cart.constants.js';

export class AddCartItemDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @Min(1)
  @Max(MAX_CART_ITEM_QUANTITY)
  quantity: number;
}
