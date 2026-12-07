'use client';

import { useState } from 'react';
import { OrderDetailResponse } from '@/lib/api-types';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { FileText, Printer, TicketPercent } from 'lucide-react';
import { getOrderDiscounts } from '@/lib/cassa/order-discounts';
import { ReprintDialog } from '@/components/cassa/dialogs/ReprintDialog';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/lib/contexts/SettingsContext';

interface MobileOrderDetailDrawerProps {
    order: OrderDetailResponse | null;
    open: boolean;
    loading: boolean;
    onClose: () => void;
}

export function MobileOrderDetailDrawer({ order, open, loading, onClose }: MobileOrderDetailDrawerProps) {
    const [reprintOpen, setReprintOpen] = useState(false);
    const { t } = useTranslation();
    const { formatPrice, formatDateTime } = useSettings();
    const discounts = order ? getOrderDiscounts(order) : null;

    return (
        <>
            <Drawer open={open} onOpenChange={(isOpen) => { if (!isOpen) { (document.activeElement as HTMLElement)?.blur(); onClose(); } }}>
                <DrawerContent className="flex flex-col" style={{ maxHeight: '92dvh' }}>
                    <DrawerHeader className="pb-2">
                        <DrawerTitle className="flex items-center justify-center gap-2">
                            <FileText className="h-5 w-5" />
                            {t('orderDetailDialog.title')} {order?.displayCode}
                        </DrawerTitle>
                        <DrawerDescription className="text-center">{t('orderDetailDialog.description')}</DrawerDescription>
                    </DrawerHeader>

                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <p className="text-muted-foreground">{t('orderDetailDialog.loading')}</p>
                        </div>
                    ) : order ? (
                        <div className="flex-1 min-h-0 overflow-y-auto px-4">
                            <div className="space-y-4 pb-4">
                                {/* Info grid */}
                                <div className="grid grid-cols-2 gap-3 p-3 bg-muted dark:bg-muted/40 rounded-lg">
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.customer')}</p>
                                        <p className="font-semibold text-sm truncate">{order.customer}</p>
                                    </div>
                                    {order.table !== 'NO_TABLE_PRESET' && (
                                        <div>
                                            <p className="text-xs text-muted-foreground">{t('orderDetailDialog.table')}</p>
                                            <p className="font-medium text-sm truncate">{order.table}</p>
                                        </div>
                                    )}
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.code')}</p>
                                        <p className="font-mono font-bold text-amber-600">{order.displayCode}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.ticket')}</p>
                                        <p className="font-mono font-bold text-amber-600">{order.ticketNumber ?? 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.payment')}</p>
                                        <p className="font-mono font-bold text-amber-600 text-sm">
                                            {order.paymentMethod === 'CARD'
                                                ? t('orderDetailDialog.paymentCard')
                                                : order.paymentMethod === 'CASH'
                                                    ? t('orderDetailDialog.paymentCash')
                                                    : order.paymentMethod || 'N/A'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.status')}</p>
                                        <p className="font-mono font-bold text-amber-600 text-sm">
                                            {order.status === 'PENDING' ? t('orderDetailDialog.statusPending')
                                                : order.status === 'CONFIRMED' ? t('orderDetailDialog.statusConfirmed')
                                                    : order.status === 'COMPLETED' ? t('orderDetailDialog.statusReady')
                                                        : order.status === 'PICKED_UP' ? t('orderDetailDialog.statusPickedUp')
                                                            : order.status || 'N/A'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.creationDate')}</p>
                                        <p className="text-xs">
                                            {formatDateTime(order.createdAt)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.cashRegister')}</p>
                                        <p className="text-sm font-bold text-amber-600">{order.cashRegister?.name ?? 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.operator')}</p>
                                        <p className="text-sm font-bold text-amber-600">{order.user?.username ?? 'N/A'}</p>
                                    </div>
                                </div>

                                {/* Items by category */}
                                <div className="space-y-2">
                                    <h4 className="font-semibold text-sm">{t('orderDetailDialog.products')}</h4>
                                    <div className="space-y-3">
                                        {order.categorizedItems.map((catItem, catIndex) => (
                                            <div key={catIndex}>
                                                <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-1">
                                                    {catItem.category.name}
                                                </p>
                                                <div className="border rounded-lg divide-y">
                                                    {catItem.items.map((item, itemIndex) => {
                                                        const unitSurcharge = parseFloat(item.unitSurcharge || '0');
                                                        return (
                                                            <div key={itemIndex} className="flex items-start justify-between px-3 py-2 gap-2">
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-sm font-medium truncate">{item.food.name}</p>
                                                                    {item.notes && (
                                                                        <p className="text-xs text-muted-foreground">{t('orderDetailDialog.notes')} {item.notes}</p>
                                                                    )}
                                                                    <p className="text-xs text-muted-foreground">
                                                                        {item.quantity} × {formatPrice(parseFloat(item.unitPrice))}
                                                                    </p>
                                                                </div>
                                                                <div className="text-right shrink-0">
                                                                    <p className="text-sm font-bold">{formatPrice(parseFloat(item.total))}</p>
                                                                    {unitSurcharge > 0 && (
                                                                        <p className="text-xs text-amber-600">(+{formatPrice(unitSurcharge)})</p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Totals */}
                                <div className="p-3 bg-amber-500/20 rounded-lg border border-amber-500/20 space-y-1">
                                    <div className="flex justify-between text-xs">
                                        <span className="font-semibold">{t('orderDetailDialog.subtotal')}</span>
                                        <span className="text-muted-foreground font-bold">{formatPrice(parseFloat(order.subTotal))}</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="font-semibold">{t('orderDetailDialog.totalSurcharges')}</span>
                                        <span className="text-amber-600 font-bold">{formatPrice(parseFloat(order.surcharge?.toString() || '0'))}</span>
                                    </div>
                                    {!discounts!.usedCode ? (
                                        <div className="flex justify-between text-xs">
                                            <span className="font-semibold">{t('orderDetailDialog.discount')}</span>
                                            <span className="text-green-600 font-bold">{formatPrice(discounts!.total)}</span>
                                        </div>
                                    ) : (
                                        <>
                                            {discounts!.manual > 0 && (
                                                <div className="flex justify-between text-xs">
                                                    <span className="font-semibold">{t('orderDetailDialog.manualDiscount')}</span>
                                                    <span className="text-green-600 font-bold">{formatPrice(discounts!.manual)}</span>
                                                </div>
                                            )}
                                            <div className="flex justify-between gap-2 text-xs">
                                                <span className="font-semibold flex items-center gap-1 min-w-0">
                                                    <TicketPercent className="h-3.5 w-3.5 shrink-0 text-green-600" />
                                                    <span className="truncate">
                                                        {t('orderDetailDialog.codeDiscount')}
                                                        {discounts!.code && (
                                                            <span className="ml-1 font-mono font-bold text-green-600">{discounts!.code}</span>
                                                        )}
                                                        :
                                                    </span>
                                                </span>
                                                <span className="text-green-600 font-bold">{formatPrice(discounts!.campaign)}</span>
                                            </div>
                                        </>
                                    )}
                                    <div className="flex justify-between pt-1 border-t">
                                        <span className="text-lg font-semibold">{t('orderDetailDialog.total')}</span>
                                        <span className="text-lg font-bold text-amber-600">{formatPrice(parseFloat(order.total))}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : null}

                    <div className="flex gap-3 p-4 border-t shrink-0">
                        <Button
                            variant="outline"
                            className="flex-1 h-11 cursor-pointer"
                            disabled={!order || order.status === 'PENDING'}
                            onClick={() => setReprintOpen(true)}
                        >
                            <Printer className="h-4 w-4 mr-2" />
                            {t('orderDetailDialog.print')}
                        </Button>
                        <Button
                            variant="outline"
                            className="flex-1 h-11 cursor-pointer"
                            onClick={onClose}
                        >
                            {t('orderDetailDialog.close')}
                        </Button>
                    </div>
                </DrawerContent>
            </Drawer>

            {order && (
                <ReprintDialog
                    order={order}
                    open={reprintOpen}
                    onClose={() => setReprintOpen(false)}
                />
            )}
        </>
    );
}
