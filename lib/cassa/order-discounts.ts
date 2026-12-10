import type { OrderDetailResponse } from '@/lib/api-types';

const toNumber = (value: string | number | null | undefined) => parseFloat(value?.toString() || '0') || 0;

/**
 * Splits the discount of an order into its manual part and the part given by a discount code,
 * so the order detail can tell whether a code was used and which one
 */
export function getOrderDiscounts(order: OrderDetailResponse) {
    const total = toNumber(order.discount);
    const campaign = toNumber(order.campaignDiscount);
    const usedCode = campaign > 0 || !!order.discountCode;
    return {
        total,
        // Older responses have no split: the whole discount is the manual one
        manual: usedCode ? toNumber(order.manualDiscount) : total,
        campaign,
        usedCode,
        code: order.discountCode?.code ?? null,
        campaignName: order.discountCode?.campaign.name ?? null,
    };
}
