// Shared types. `ProductDTO` mirrors what the Velora Express API returns (a MongoDB document);
// `Product` is the shape the UI uses (same adapter idea as frontend/src/services/api.js → normalizeProduct).

export type Gender = 'Her' | 'Him' | 'Unisex';
export type Family = 'Floral' | 'Woody' | 'Oriental' | 'Fresh' | 'Citrus' | 'Gourmand' | 'Musky';

export const GENDERS: readonly Gender[] = ['Her', 'Him', 'Unisex'];
export const FAMILY_ORDER: readonly Family[] = ['Floral', 'Woody', 'Oriental', 'Fresh', 'Citrus', 'Gourmand', 'Musky'];

export interface Notes {
  top: string[];
  heart: string[];
  base: string[];
}

/** One document of GET /api/products (fields may be missing in odd data, so everything is optional here). */
export interface ProductDTO {
  _id: string;
  slug: string;
  name: string;
  brand?: string;
  description?: string;
  price: number;
  category?: string;
  imageUrl?: string;
  stock?: number;
  gender: Gender;
  family: Family;
  familyLabel?: string;
  size?: string;
  bestseller?: boolean;
  featured?: boolean;
  smellsLike?: string;
  notes?: Partial<Notes>;
  sortOrder?: number;
}

export interface Product {
  /** The ORIGINAL Velora product id (the API calls it `slug`). Used in routes, favourites, bag and orders. */
  id: string;
  /** MongoDB id (kept for completeness; the app always uses `id`). */
  mongoId: string;
  brand: string;
  name: string;
  gender: Gender;
  family: Family;
  familyLabel: string;
  /** "Eau de parfum", "Fragrance"... (the API calls it `category`) */
  type: string;
  price: number;
  size: string;
  bestseller: boolean;
  featured: boolean;
  description: string;
  smellsLike: string;
  notes: Notes;
  /** Raw imageUrl from the API, e.g. "/assets/perfumes/dior-sauvage.jpg" */
  imageUrl: string;
  stock: number;
  /** Position in the API's own ordering (sort=featured), used to keep the original catalogue order. */
  position: number;
}

export interface BagLine {
  id: string;
  qty: number;
}

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name';

export interface FilterState {
  query: string;
  gender: Gender | 'All';
  families: Family[];
  bestsellerOnly: boolean;
  inStockOnly: boolean;
  minPrice: number | null;
  maxPrice: number | null;
  sort: SortKey;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface CheckoutCustomer {
  fullName: string;
  phone: string;
  city: string;
  address: string;
}

/** What the API returns for a created / tracked order (the "public view": no phone, no address). */
export interface OrderView {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  customer: { fullName: string; city: string };
  items: { slug: string; name: string; quantity: number; unitPrice: number; lineTotal: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  updatedAt?: string;
}

export interface FieldError {
  field: string;
  message: string;
}
