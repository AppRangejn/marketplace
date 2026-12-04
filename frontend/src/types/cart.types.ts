export interface CartItem {
  productId: string;
  name: string;
  imageUrl: string | null;
  price: number;
  quantity: number;
  stock: number;
  isAvailable: boolean;
  lineTotal: number;
}

export interface Cart {
  items: CartItem[];
  totalQuantity: number;
  totalAmount: number;
}

export interface CartProductSnapshot {
  name: string;
  price: number;
  imageUrl: string | null;
  stock: number;
}

export interface AddCartItemRequest {
  productId: string;
  quantity: number;
  product?: CartProductSnapshot;
}

export interface UpdateCartItemRequest {
  productId: string;
  quantity: number;
}

export interface GuestCartLine {
  productId: string;
  quantity: number;
}

export interface CartAdjustment {
  productId: string;
  requested: number;
  quantity: number;
  reason: 'unavailable' | 'limited';
}

export interface MergeCartResponse {
  cart: Cart;
  adjustments: CartAdjustment[];
}
