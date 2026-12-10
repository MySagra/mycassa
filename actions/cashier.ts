'use server';

import { getAuthToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { redirect } from 'next/navigation';
import type { ValidateDiscountCodeResponse } from '@/lib/api-types';

function isRedirectError(error: any) {
  return error && (
    error.digest?.startsWith('NEXT_REDIRECT') ||
    error.message === 'NEXT_REDIRECT'
  );
}

async function authHeaders(): Promise<HeadersInit> {
  const token = await getAuthToken();
  if (!token) {
    redirect('/login');
  }
  return {
    'Content-Type': 'application/json',
    'Cookie': `${AUTH_COOKIE_NAME}=${token}`,
  };
}

function getDailyOrderDateRange() {
  const now = new Date();
  const CUTOFF_HOUR_UTC = 8;

  const baseDate = new Date(now);
  if (now.getUTCHours() < CUTOFF_HOUR_UTC) {
    baseDate.setUTCDate(baseDate.getUTCDate() - 1);
  }

  const nextDate = new Date(baseDate);
  nextDate.setUTCDate(baseDate.getUTCDate() + 1);

  const dateFrom = `${baseDate.toISOString().split('T')[0]}T07%3A59%3A00Z`;
  const dateTo = `${nextDate.toISOString().split('T')[0]}T08%3A00%3A00Z`;

  return { dateFrom, dateTo };
}

function errBody(errorData: any, fallback: string) {
  return {
    error: errorData.message || fallback,
    code: (errorData.type ?? errorData.code ?? errorData.error) as string | undefined,
  };
}

export async function getStations() {
  try {
    const headers = await authHeaders();

    const [categoriesRes, stationsRes] = await Promise.all([
      fetch(`${process.env.API_URL}/v1/categories?include=foods.ingredients&foodsAvailable=all`, {
        headers,
        cache: 'no-store',
      }),
      fetch(`${process.env.API_URL}/v1/stations`, {
        headers,
        cache: 'no-store',
      }),
    ]);

    if (!categoriesRes.ok || !stationsRes.ok) {
      const failedRes = !categoriesRes.ok ? categoriesRes : stationsRes;
      const errorData = await failedRes.json().catch(() => ({}));
      return { success: false as const, status: failedRes.status, ...errBody(errorData, 'Errore nel caricamento delle stazioni') };
    }

    const categories = await categoriesRes.json();
    const stations = await stationsRes.json();

    return { success: true as const, data: { categories, stations } };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getStations error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

/** @deprecated Use getStations instead */
export async function getCategories() {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/categories?include=foods.ingredients`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nel caricamento delle categorie') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getCategories error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getFoodById(foodId: string) {
  if (!foodId || typeof foodId !== 'string') {
    return { success: false as const, status: 400, error: 'ID cibo non valido' };
  }

  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/foods/${foodId}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nel caricamento del cibo') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getFoodById error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getTodayOrders() {
  try {
    const headers = await authHeaders();
    const { dateFrom, dateTo } = getDailyOrderDateRange();

    const response = await fetch(`${process.env.API_URL}/v1/orders?page=1&limit=20&sortBy=createdAt&status=PENDING&dateFrom=${dateFrom}&dateTo=${dateTo}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile caricare gli ordini di oggi') };
    }

    const orders = (await response.json()).data;
    return { success: true as const, data: orders };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getTodayOrders error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getAllTodayOrders() {
  try {
    const headers = await authHeaders();
    const { dateFrom, dateTo } = getDailyOrderDateRange();

    const response = await fetch(`${process.env.API_URL}/v1/orders?page=1&limit=20&sortBy=createdAt&dateFrom=${dateFrom}&dateTo=${dateTo}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile caricare tutti gli ordini di oggi') };
    }

    const orders = (await response.json()).data;
    return { success: true as const, data: orders };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getAllTodayOrders error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getOrderByCode(code: string) {
  if (!code || typeof code !== 'string') {
    return { success: false as const, status: 400, error: 'Codice ordine non valido' };
  }

  const { dateFrom, dateTo } = getDailyOrderDateRange();

  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/orders?displayCode=${encodeURIComponent(code)}&page=1&limit=20&sortBy=createdAt&dateFrom=${dateFrom}&dateTo=${dateTo}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile caricare l\'ordine') };
    }

    const data = await response.json();
    const order = data.data[0];

    if (!order) {
      return { success: false as const, status: 404, error: 'L\'ordine non esiste' };
    }

    const orderDetailResult = await getOrderByOrderId(order.id);
    if (!orderDetailResult.success) {
      return orderDetailResult;
    }
    return { success: true as const, data: orderDetailResult.data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getOrderByCode error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getOrderByOrderId(orderId: string) {
  if (!orderId || typeof orderId !== 'string') {
    return { success: false as const, status: 400, error: 'ID ordine non valido' };
  }

  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/orders/${orderId}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile caricare l\'ordine') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getOrderByOrderId error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function searchDailyOrders(searchValue: string) {
  if (!searchValue || typeof searchValue !== 'string') {
    return { success: false as const, status: 400, error: 'Valore di ricerca non valido' };
  }

  const { dateFrom, dateTo } = getDailyOrderDateRange();

  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/orders?search=${searchValue}&page=1&limit=20&sortBy=createdAt&status=PENDING&dateFrom=${dateFrom}&dateTo=${dateTo}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nella ricerca degli ordini') };
    }

    const data = (await response.json()).data;
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('searchDailyOrders error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function searchAllDailyOrders(searchValue: string) {
  if (!searchValue || typeof searchValue !== 'string') {
    return { success: false as const, status: 400, error: 'Valore di ricerca non valido' };
  }

  const { dateFrom, dateTo } = getDailyOrderDateRange();

  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/orders?search=${searchValue}&page=1&limit=20&sortBy=createdAt&dateFrom=${dateFrom}&dateTo=${dateTo}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nella ricerca di tutti gli ordini') };
    }

    const data = (await response.json()).data;
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('searchAllDailyOrders error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

const ADVANCED_STATUSES = ['PENDING', 'CONFIRMED', 'PARTIAL', 'COMPLETED', 'PICKED_UP', 'CANCELLED'];
const ADVANCED_SORT_FIELDS = ['createdAt', 'confirmedAt', 'completedAt'];
const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Advanced search over today's orders (same filters as the admin panel, no date picker).
 * With no status chosen it follows the sidebar toggle: pending only, or every order.
 */
export async function searchAdvancedDailyOrders(
  filters: {
    displayCode?: string;
    ticketNumber?: string;
    status?: string[];
    food?: string[];
    category?: string[];
    onlyDiscounted?: boolean;
    sortBy?: string;
  },
  showAllOrders: boolean,
) {
  const { dateFrom, dateTo } = getDailyOrderDateRange();

  const params = new URLSearchParams({ page: '1', limit: '20' });
  const code = (filters.displayCode ?? '').trim().toUpperCase();
  if (/^[A-Z0-9]{3,5}$/.test(code)) params.set('displayCode', code);
  const ticket = (filters.ticketNumber ?? '').trim();
  if (/^[1-9]\d*$/.test(ticket)) params.set('ticketNumber', ticket);

  const status = (filters.status ?? []).filter((s) => ADVANCED_STATUSES.includes(s));
  if (status.length > 0) status.forEach((s) => params.append('status', s));
  else if (!showAllOrders) params.set('status', 'PENDING');

  (filters.food ?? []).filter((id) => SAFE_ID_RE.test(id)).forEach((id) => params.append('food', id));
  (filters.category ?? []).filter((id) => SAFE_ID_RE.test(id)).forEach((id) => params.append('category', id));
  if (filters.onlyDiscounted) params.set('onlyDiscounted', 'true');
  params.set('sortBy', filters.sortBy && ADVANCED_SORT_FIELDS.includes(filters.sortBy) ? filters.sortBy : 'createdAt');

  try {
    const headers = await authHeaders();
    // dateFrom/dateTo are already URL-encoded
    const response = await fetch(`${process.env.API_URL}/v1/orders?${params.toString()}&dateFrom=${dateFrom}&dateTo=${dateTo}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nella ricerca avanzata degli ordini') };
    }

    const data = (await response.json()).data;
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('searchAdvancedDailyOrders error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function createOrder(orderData: {
  table: string;
  customer: string;
  orderItems: Array<{
    foodId: string;
    quantity: number;
    notes?: string;
    surcharge: number;
  }>;
  confirm?: {
    paymentMethod: string;
    userId: string;
    cashRegisterId: string;
    discount: number;
    discountCode?: string;
  };
}) {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify(orderData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile creare l\'ordine') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('createOrder error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function confirmOrder(orderData: {
  orderId: string;
  paymentMethod: string;
  userId: string;
  cashRegisterId: string;
  discount: number;
  discountCode?: string;
  customer?: string;
  table?: string;
  orderItems: Array<{
    foodId: string;
    quantity: number;
    notes?: string;
    surcharge: number;
  }>;
}) {
  try {
    const headers = await authHeaders();
    const { orderId, ...bodyData } = orderData;

    const response = await fetch(`${process.env.API_URL}/v1/orders/${orderId}/confirm`, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile confermare l\'ordine') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('confirmOrder error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function validateDiscountCode(code: string) {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/discount-codes/${encodeURIComponent(code)}/validate`, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Codice sconto non valido') };
    }

    const data: ValidateDiscountCodeResponse = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('validateDiscountCode error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getCashRegisters() {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/cash-registers?enabled=true`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nel caricamento delle casse') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getCashRegisters error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getUsers() {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/users`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nel caricamento degli utenti') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getUsers error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getAllIngredients() {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/ingredients`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nel caricamento degli ingredienti') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getAllIngredients error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function getPrinterById(printerId: string) {
  if (!printerId || typeof printerId !== 'string') {
    return { success: false as const, status: 400, error: 'ID stampante non valido' };
  }

  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/printers/${printerId}`, {
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Errore nel caricamento della stampante') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('getPrinterById error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function generalClosure(cashRegisterId: string, range?: { from: string; to: string }) {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/reports/general-closure`, {
      method: 'POST',
      headers,
      // Without a range the backend prints the standard daily closure (from 7:00 to now)
      body: JSON.stringify({
        cashRegister: cashRegisterId,
        ...(range && { from: new Date(range.from).toISOString(), to: new Date(range.to).toISOString() }),
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile eseguire la chiusura cashier') };
    }

    const data = await response.json().catch(() => ({}));
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('generalClosure error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function cancelOrder(orderId: string) {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/orders/${orderId}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile annullare l\'ordine') };
    }

    return { success: true as const };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('cancelOrder error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function reprintOrder(orderId: string, body: {
  orderItems: string[];
  reprintReceipt: boolean;
}) {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/orders/${orderId}/reprint`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile eseguire la ristampa') };
    }

    const data = await response.json();
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('reprintOrder error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}

export async function openDrawer(cashRegisterId: string) {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${process.env.API_URL}/v1/cash-registers/${cashRegisterId}/open-drawer`, {
      method: 'POST',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { success: false as const, status: response.status, ...errBody(errorData, 'Impossibile aprire il cassetto') };
    }

    const data = await response.json().catch(() => ({}));
    return { success: true as const, data };
  } catch (error: any) {
    if (isRedirectError(error)) throw error;
    console.error('openDrawer error:', error);
    return { success: false as const, status: 0, error: error.message || 'Errore sconosciuto' };
  }
}
