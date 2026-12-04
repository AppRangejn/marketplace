import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { MAX_CART_ITEM_QUANTITY } from '../../constants/product.constants';
import type { GuestCartLine } from '../../types';

export const GUEST_CART_STORAGE_KEY = 'marketplace:guest-cart';
export const MAX_GUEST_CART_LINES = 50;

export interface GuestCartState {
  items: GuestCartLine[];
  merging?: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const clampQuantity = (quantity: number) =>
  Math.min(Math.max(Math.trunc(quantity), 1), MAX_CART_ITEM_QUANTITY);

export function parseGuestCart(raw: string | null): GuestCartState {
  try {
    const parsed = JSON.parse(raw ?? '') as { items?: unknown };
    if (!Array.isArray(parsed.items)) return { items: [] };
    const items = parsed.items
      .filter(
        (i): i is GuestCartLine =>
          !!i &&
          typeof i === 'object' &&
          typeof (i as GuestCartLine).productId === 'string' &&
          UUID.test((i as GuestCartLine).productId) &&
          Number.isFinite((i as GuestCartLine).quantity),
      )
      .slice(0, MAX_GUEST_CART_LINES)
      .map((i) => ({
        productId: i.productId,
        quantity: clampQuantity(i.quantity),
      }));
    return { items };
  } catch {
    return { items: [] };
  }
}

export function loadGuestCart(): GuestCartState {
  if (typeof localStorage === 'undefined') return { items: [] };
  return parseGuestCart(localStorage.getItem(GUEST_CART_STORAGE_KEY));
}

const guestCartSlice = createSlice({
  name: 'guestCart',
  initialState: (): GuestCartState => ({ items: [] }),
  reducers: {
    guestItemAdded(
      state,
      { payload }: PayloadAction<GuestCartLine & { max?: number }>,
    ) {
      const max = Math.min(
        payload.max ?? MAX_CART_ITEM_QUANTITY,
        MAX_CART_ITEM_QUANTITY,
      );
      const existing = state.items.find(
        (i) => i.productId === payload.productId,
      );
      if (existing) {
        existing.quantity = Math.min(existing.quantity + payload.quantity, max);
      } else if (state.items.length < MAX_GUEST_CART_LINES) {
        state.items.push({
          productId: payload.productId,
          quantity: Math.min(clampQuantity(payload.quantity), max),
        });
      }
    },
    guestQuantitySet(state, { payload }: PayloadAction<GuestCartLine>) {
      const item = state.items.find((i) => i.productId === payload.productId);
      if (item) item.quantity = clampQuantity(payload.quantity);
    },
    guestItemRemoved(state, { payload }: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.productId !== payload);
    },
    guestItemsPruned(state, { payload }: PayloadAction<string[]>) {
      const gone = new Set(payload);
      state.items = state.items.filter((i) => !gone.has(i.productId));
    },
    guestCartCleared(state) {
      state.items = [];
    },
    guestCartReplaced(state, { payload }: PayloadAction<GuestCartState>) {
      state.items = payload.items;
    },
    guestMergeStarted(state) {
      state.merging = true;
    },
    guestMergeFinished(state) {
      state.merging = false;
    },
  },
  selectors: {
    selectGuestItems: (s) => s.items,
    selectGuestQuantity: (s) => s.items.reduce((sum, i) => sum + i.quantity, 0),
    selectIsMergingGuestCart: (s) => !!s.merging,
  },
});

export const {
  guestItemAdded,
  guestQuantitySet,
  guestItemRemoved,
  guestItemsPruned,
  guestCartCleared,
  guestCartReplaced,
  guestMergeStarted,
  guestMergeFinished,
} = guestCartSlice.actions;
export const {
  selectGuestItems,
  selectGuestQuantity,
  selectIsMergingGuestCart,
} = guestCartSlice.selectors;
export default guestCartSlice;
