'use client';

import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Toggle } from '@/components/ui/toggle';
import { Button } from '@/components/ui/button';
import { Check, CheckCheck, Search, SlidersHorizontal } from 'lucide-react';
import { DailyOrder } from '@/lib/cassa/types';
import { DailyOrderCard } from '@/components/cassa/daily-orders/DailyOrderCard';
import { useTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import type { Category } from '@/lib/api-types';
import { cn } from '@/lib/utils';
import { countActiveFilters, toOrdersMenu, type AdvancedOrderFilters } from '@/lib/cassa/advanced-filters';
import { DailyOrdersAdvancedSearchDialog } from '@/components/cassa/daily-orders/DailyOrdersAdvancedSearchDialog';
import { AdvancedFiltersSummary } from '@/components/cassa/daily-orders/AdvancedFiltersSummary';

interface MobileVerificaDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    orders: DailyOrder[];
    searchQuery: string;
    loading: boolean;
    showAllOrders: boolean;
    onSearchChange: (value: string) => void;
    onViewDetail: (orderId: string) => void;
    onLoadToCart: (order: DailyOrder) => void;
    onCancelOrder: (orderId: string) => void;
    onToggleAllOrders: () => void;
    categories: Category[];
    advancedFilters: AdvancedOrderFilters | null;
    advancedDialogFilters: AdvancedOrderFilters;
    onApplyAdvanced: (filters: AdvancedOrderFilters) => void;
    onClearAdvanced: () => void;
}

export function MobileVerificaDrawer({
    open,
    onOpenChange,
    orders,
    searchQuery,
    loading,
    showAllOrders,
    onSearchChange,
    onViewDetail,
    onLoadToCart,
    onCancelOrder,
    onToggleAllOrders,
    categories,
    advancedFilters,
    advancedDialogFilters,
    onApplyAdvanced,
    onClearAdvanced,
}: MobileVerificaDrawerProps) {
    const { t } = useTranslation();
    const [localInput, setLocalInput] = useState(searchQuery);
    const [advancedOpen, setAdvancedOpen] = useState(false);
    const menu = useMemo(() => toOrdersMenu(categories), [categories]);
    const advancedCount = advancedFilters ? countActiveFilters(advancedFilters) : 0;

    const handleSearch = () => {
        onSearchChange(localInput);
    };

    return (
        <Drawer open={open} onOpenChange={(val) => { if (!val) (document.activeElement as HTMLElement)?.blur(); onOpenChange(val); }}>
            <DrawerContent className="flex flex-col h-[88dvh]">
                <DrawerHeader className="pb-2 shrink-0">
                    <DrawerTitle>{t('dailyOrders.title')}</DrawerTitle>
                </DrawerHeader>

                <div className="px-4 pb-3 shrink-0 flex items-center gap-2">
                    <Input
                        autoComplete="off"
                        placeholder={t('dailyOrders.searchPlaceholder')}
                        value={localInput}
                        onChange={(e) => setLocalInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        className="flex-1"
                    />
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={handleSearch}
                        className="shrink-0 cursor-pointer"
                    >
                        <Search className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setAdvancedOpen(true)}
                        aria-label={t('dailyOrders.advButton')}
                        className={cn(
                            'relative shrink-0 cursor-pointer text-primary hover:text-primary',
                            advancedFilters && 'border-primary/50 bg-primary/10 hover:bg-primary/15',
                        )}
                    >
                        <SlidersHorizontal className="h-4 w-4" />
                        {advancedCount > 0 && (
                            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold tabular-nums text-primary-foreground ring-2 ring-background">
                                {advancedCount}
                            </span>
                        )}
                    </Button>
                    <Toggle
                        variant="outline"
                        pressed={showAllOrders}
                        onPressedChange={onToggleAllOrders}
                        aria-label={t('dailyOrders.showAllOrders')}
                        className="shrink-0"
                    >
                        {showAllOrders ? (
                            <CheckCheck className="h-4 w-4" />
                        ) : (
                            <Check className="h-4 w-4" />
                        )}
                    </Toggle>
                </div>

                {advancedFilters && (
                    <AdvancedFiltersSummary
                        className="px-4 pb-3 shrink-0"
                        filters={advancedFilters}
                        menu={menu}
                        onEdit={() => setAdvancedOpen(true)}
                        onClear={onClearAdvanced}
                    />
                )}

                <DailyOrdersAdvancedSearchDialog
                    open={advancedOpen}
                    onOpenChange={setAdvancedOpen}
                    filters={advancedDialogFilters}
                    menu={menu}
                    onApply={(filters) => {
                        // Advanced filters replace the plain search
                        setLocalInput('');
                        onApplyAdvanced(filters);
                    }}
                />

                <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 space-y-3 pt-3">
                    {orders.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8 text-sm select-none">
                            {loading ? t('dailyOrders.loading') : t('dailyOrders.noOrders')}
                        </p>
                    ) : (
                        orders.map((order) => (
                            <DailyOrderCard
                                key={order.id}
                                order={order}
                                searchQuery={searchQuery}
                                onViewDetail={() => onViewDetail(order.id)}
                                onLoadToCart={() => {
                                    onLoadToCart(order);
                                    onOpenChange(false);
                                }}
                                onCancelOrder={() => onCancelOrder(order.id)}
                            />
                        ))
                    )}
                </div>
            </DrawerContent>
        </Drawer>
    );
}
