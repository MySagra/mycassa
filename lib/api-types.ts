// API Types based on Swagger documentation

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: {
    username: string;
    role: string;
  };
  accessToken: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface ErrorResponse {
  message: string;
}

export interface User {
  id: number;
  username: string;
  role: {
    id: number;
    name: string;
  };
}

// Category Types
export interface Category {
  id: number;
  name: string;
  available: boolean;
  position: number;
  foods?: Food[];
}

// Category with Foods (grouped response)
export interface CategoryWithFoods extends Category {
  foods: Food[];
}

// Food Types
export interface Food {
  id: string;
  name: string;
  description?: string;
  price: number;
  categoryId: number;
  available: boolean;
  category?: {
    id: number;
    name: string;
    available: boolean;
    position: number;
  };
  ingredients?: Ingredient[];
}

export interface Ingredient {
  id: string;
  name: string;
  surcharge?: string;
}

// Order Types
export interface OrderItem {
  foodId: string;
  quantity: number;
  notes?: string;
  surcharge: number;
}

export interface CartItem {
  food: Food;
  quantity: number;
  notes?: string;
}

// Extended CartItem to include ingredient quantities and unique ID
export interface ExtendedCartItem extends CartItem {
  cartItemId: string; // Unique identifier for each cart item
  ingredientQuantities?: Record<string, number>; // ingredientId -> quantity
  extraIngredients?: Record<string, number>; // extra ingredientId -> quantity
}

export interface OrderRequest {
  table: number;
  customer: string;
  orderItems: OrderItem[];
}

export interface OrderResponse {
  id: string;
  displayCode: string;
  table: string;
  customer: string;
  subTotal: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  orderItems: boolean;
}

export interface OrderStationState {
  id: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'PARTIAL';
  orderId: string;
  stationId: string;
  updatedAt?: string;
  station?: {
    id: string;
    name: string;
  };
}

export interface OrderDetailResponse {
  id: string;
  displayCode: string;
  table: string;
  customer: string;
  subTotal: string;
  total: string;
  notes?: string;
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'PICKED_UP' | 'CANCELLED';
  paymentMethod?: PaymentMethod;
  discount?: number;
  /** Discount applied by the operator */
  manualDiscount?: string | number;
  /** Discount given by the redeemed discount code */
  campaignDiscount?: string | number;
  /** Discount code redeemed on the order, null when none */
  discountCode?: OrderDiscountCode | null;
  surcharge?: number;
  ticketNumber?: number | null;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  userId?: string;
  cashRegisterId?: string;
  orderStationStates?: OrderStationState[];
  categorizedItems: CategorizedItems[];
  user?: {
    id: string;
    username: string;
    roleId: string;
  };
  cashRegister?: {
    id: string;
    name: string;
    enabled: boolean;
    defaultPrinterId?: string | null;
  };
}

export interface CategorizedItems {
  category: {
    id: string;
    name: string;
  };
  items: OrderItemDetailed[];
}

export interface OrderItemDetailed {
  id: string;
  quantity: number;
  notes?: string;
  total: string;
  unitPrice: string;
  unitSurcharge: string;
  food: FoodWithIngredients;
}

export interface FoodWithIngredients {
  id: string;
  name: string;
  description?: string;
  price: string;
  available: boolean;
  ingredients?: Ingredient[];
  printerId?: string;
}

// Confirm Order Types
export interface ConfirmOrderRequest {
  orderId: string;
  paymentMethod: PaymentMethod;
  discount?: number;
  orderItems: OrderItem[];
}

export interface ConfirmedOrderResponse {
  id: string;
  orderId: string;
  ticketNumber: number | null;
  status: 'CONFIRMED' | 'COMPLETED' | 'PICKED_UP';
  paymentMethod: PaymentMethod;
  discount: number;
  surcharge: number;
  total: number;
  confirmedAt: string;
}

// Payment Methods
export type PaymentMethod = 'CASH' | 'CARD';

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
  },
  CATEGORIES: {
    ALL: '/v1/categories',
    AVAILABLE: '/v1/categories/available',
    BY_ID: (id: number) => `/v1/categories/${id}`,
  },
  FOODS: {
    ALL: '/v1/foods',
    AVAILABLE: '/v1/foods/available',
    BY_CATEGORY: (id: number) => `/v1/foods/available/categories/${id}`,
    BY_ID: (id: string) => `/v1/foods/${id}`,
  },
  ORDERS: {
    CREATE: '/v1/orders',
    ALL: '/v1/orders',
    BY_CODE: (code: string) => `/v1/orders/${code}`,
    TODAY: '/v1/orders/day/today',
    CONFIRM: '/v1/confirm-order',
    REPRINT: (id: string) => `/v1/orders/${id}/reprint`,
    DELETE: (id: string) => `/v1/orders/${id}`,
  },
  USERS: '/v1/users',
  ROLES: '/v1/roles',
  INGREDIENTS: '/v1/ingredients',
  STATS: {
    TOTAL_ORDERS: '/v1/stats/total-orders',
    FOODS_ORDERED: '/v1/stats/foods-ordered',
    REVENUE: '/v1/stats/revenue',
  },
} as const;

// Discount codes
export type DiscountType = 'FIXED' | 'PERCENT';

export interface ValidateDiscountCodeResponse {
  code: string;
  campaign: {
    id: string;
    name: string;
    type: DiscountType;
    value: string;
    validTo: string | null;
  };
}

/** Discount code validated in the cash desk, redeemed by the server when the order is confirmed */
export interface AppliedDiscountCode {
  code: string;
  campaignName: string;
  type: DiscountType;
  value: number;
}

/** Discount code redeemed on an order (AppliedDiscountCode in the core) */
export interface OrderDiscountCode {
  code: string;
  campaign: {
    id: string;
    name: string;
    type: DiscountType;
    value: string;
  };
}
