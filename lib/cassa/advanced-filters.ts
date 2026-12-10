import type { Category } from '@/lib/api-types';

// Advanced search of the daily orders sidebar. Same filters as the admin panel,
// without the creation date: the sidebar only ever shows today's orders.

export type OrderStatusFilter = 'PENDING' | 'CONFIRMED' | 'PARTIAL' | 'COMPLETED' | 'PICKED_UP' | 'CANCELLED';
export type OrdersSortBy = 'createdAt' | 'confirmedAt' | 'completedAt';

export const ORDER_STATUSES: OrderStatusFilter[] = ['PENDING', 'CONFIRMED', 'PARTIAL', 'COMPLETED', 'PICKED_UP', 'CANCELLED'];
export const SORT_FIELDS: OrdersSortBy[] = ['createdAt', 'confirmedAt', 'completedAt'];

export interface AdvancedOrderFilters {
    displayCode: string;
    ticketNumber: string;
    status: OrderStatusFilter[];
    /** Orders containing at least one of these foods (IDs) */
    food: string[];
    /** Orders containing at least one food of these categories (IDs) */
    category: string[];
    onlyDiscounted: boolean;
    sortBy: OrdersSortBy;
}

export const EMPTY_ADVANCED_FILTERS: AdvancedOrderFilters = {
    displayCode: '',
    ticketNumber: '',
    status: [],
    food: [],
    category: [],
    onlyDiscounted: false,
    sortBy: 'createdAt',
};

export function countActiveFilters(f: AdvancedOrderFilters): number {
    let n = 0;
    if (f.displayCode.trim()) n++;
    if (f.ticketNumber.trim()) n++;
    if (f.status.length > 0) n++;
    if (f.food.length > 0) n++;
    if (f.category.length > 0) n++;
    if (f.onlyDiscounted) n++;
    if (f.sortBy !== 'createdAt') n++;
    return n;
}

/**
 * Whether a just-confirmed order still belongs in the sidebar list.
 * A status chosen in the advanced search overrides the pending/all toggle.
 */
export function keepsConfirmedOrders(showAllOrders: boolean, advanced: AdvancedOrderFilters | null): boolean {
    if (advanced && advanced.status.length > 0) return advanced.status.includes('CONFIRMED');
    return showAllOrders;
}

// ─── Menu ────────────────────────────────────────────────────────────────────

/** Categories and foods the "contains" filter can pick from. */
export interface OrdersMenuCategory {
    id: string;
    name: string;
    foods: { id: string; name: string }[];
}

export function toOrdersMenu(categories: Category[]): OrdersMenuCategory[] {
    return [...categories]
        .sort((a, b) => a.position - b.position)
        .map((c) => ({
            id: String(c.id),
            name: c.name,
            foods: (c.foods ?? [])
                .map((f) => ({ id: String(f.id), name: f.name }))
                .sort((a, b) => a.name.localeCompare(b.name)),
        }));
}

/** Drops foods/categories that no longer exist (e.g. filters remembered from an older menu). */
export function pruneMenuFilters(f: AdvancedOrderFilters, menu: OrdersMenuCategory[]): AdvancedOrderFilters {
    const categoryIds = new Set(menu.map((c) => c.id));
    const foodIds = new Set(menu.flatMap((c) => c.foods.map((food) => food.id)));
    return {
        ...f,
        food: f.food.filter((id) => foodIds.has(id)),
        category: f.category.filter((id) => categoryIds.has(id)),
    };
}

// ─── Storage (browser only) ──────────────────────────────────────────────────

const STORAGE_KEY = 'mycassa-daily-orders-advanced-filters';

/** Last filters submitted in the dialog: prefill it even when no filter is applied. */
export function loadStoredFilters(): AdvancedOrderFilters | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return {
            ...EMPTY_ADVANCED_FILTERS,
            ...parsed,
            status: Array.isArray(parsed.status) ? parsed.status.filter((s: string) => ORDER_STATUSES.includes(s as OrderStatusFilter)) : [],
            food: Array.isArray(parsed.food) ? parsed.food.map(String) : [],
            category: Array.isArray(parsed.category) ? parsed.category.map(String) : [],
            sortBy: SORT_FIELDS.includes(parsed.sortBy) ? parsed.sortBy : 'createdAt',
        };
    } catch {
        return null;
    }
}

export function storeFilters(f: AdvancedOrderFilters) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(f));
    } catch {
        // storage unavailable (private mode, blocked site data): filters stay in memory only
    }
}
