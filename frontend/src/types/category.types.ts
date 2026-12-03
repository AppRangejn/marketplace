export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productsCount?: number;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  description?: string;
}
