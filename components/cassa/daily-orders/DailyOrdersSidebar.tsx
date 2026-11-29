import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DailyOrder } from '@/lib/cassa/types';
import { DailyOrderCard } from './DailyOrderCard';
import { Button } from '@/components/ui/button';
import { ArrowDownWideNarrow, ArrowLeftRight, Hash, LayoutList, Search, SlidersHorizontal, Tag, Ticket, UtensilsCrossed, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/lib/contexts/SettingsContext';
import { useMemo, useState } from 'react';
import type { Category } from '@/lib/api-types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
    countActiveFilters,
    toOrdersMenu,
    type AdvancedOrderFilters,
    type OrdersMenuCategory,
} from '@/lib/cassa/advanced-filters';
import {
    DailyOrdersAdvancedSearchDialog,
    advancedStatusConfig,
    useSortLabels,
    useStatusLabels,
} from './DailyOrdersAdvancedSearchDialog';

interface DailyOrdersSidebarProps {
    orders: DailyOrder[];
    searchQuery: string;
    loading: boolean;
    showAllOrders: boolean;
    onSearchChange: (query: string) => void;
    onViewDetail: (orderId: string) => void;
    onLoadToCart: (order: DailyOrder) => void;
    onCancelOrder: (orderId: string) => void;
    onToggleAllOrders: () => void;
    onClose: () => void;
    categories: Category[];
    /** Advanced filters currently applied (null = plain search / no filter) */
    advancedFilters: AdvancedOrderFilters | null;
    /** Filters the dialog opens with: the applied ones, or the last submitted */
    advancedDialogFilters: AdvancedOrderFilters;
    onApplyAdvanced: (filters: AdvancedOrderFilters) => void;
    onClearAdvanced: () => void;
}

export function DailyOrdersSidebar({
    orders,
    searchQuery,
    loading,
    showAllOrders,
    onSearchChange,
    onViewDetail,
    onLoadToCart,
    onCancelOrder,
    onToggleAllOrders,
    onClose,
    categories,
    advancedFilters,
    advancedDialogFilters,
    onApplyAdvanced,
    onClearAdvanced,
}: DailyOrdersSidebarProps) {
    const { t } = useTranslation();
    const showNumbers = useSettings().settings.settings.tickets.showNumbers;
    const [localInput, setLocalInput] = useState(searchQuery);
    const [advancedOpen, setAdvancedOpen] = useState(false);
    const menu = useMemo(() => toOrdersMenu(categories), [categories]);
    const advancedActive = advancedFilters !== null;
    const advancedCount = advancedFilters ? countActiveFilters(advancedFilters) : 0;

    const handleSearch = () => {
        onSearchChange(localInput);
    };

    return (
        <aside className="w-96 border-l flex flex-col bg-card h-screen animate-in">
            <div className="p-4 border-b">
                <div className="mb-3">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-lg font-semibold select-none">{t('dailyOrders.title')}</h2>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onClose}
                            className="h-7 w-7 cursor-pointer"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                    <div className="flex justify-center">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onToggleAllOrders}
                            className="text-xs font-semibold px-3 h-8 cursor-pointer gap-2"
                        >
                            <span className={!showAllOrders ? 'text-amber-500 font-bold' : 'text-muted-foreground'}>
                                {t('dailyOrders.filterPending')}
                            </span>
                            <ArrowLeftRight className="h-3 w-3 text-muted-foreground shrink-0" />
                            <span className={showAllOrders ? 'text-amber-500 font-bold' : 'text-muted-foreground'}>
                                {t('dailyOrders.filterAll')}
                            </span>
                        </Button>
                    </div>
                </div>
                {/* Search Section */}
                <div>
                    <Label htmlFor="searchQuery" className="mb-2">{t('dailyOrders.searchOrder')}</Label>
                    <div className="mt-1 flex gap-2">
                        <Input
                            autoComplete='off'
                            id="searchQuery"
                            placeholder={showNumbers ? t('dailyOrders.searchPlaceholder') + ', numero...' : t('dailyOrders.searchPlaceholder')}
                            value={localInput}
                            onChange={(e) => setLocalInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        />
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={handleSearch}
                            className="shrink-0 cursor-pointer"
                        >
                            <Search className="h-4 w-4" />
                        </Button>
                        {/* Advanced search */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setAdvancedOpen(true)}
                                    aria-label={t('dailyOrders.advButton')}
                                    className={cn(
                                        'relative shrink-0 cursor-pointer text-primary hover:text-primary',
                                        advancedActive && 'border-primary/50 bg-primary/10 hover:bg-primary/15',
                                    )}
                                >
                                    <SlidersHorizontal className="h-4 w-4" />
                                    {advancedActive && advancedCount > 0 && (
                                        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold tabular-nums text-primary-foreground ring-2 ring-background">
                                            {advancedCount}
                                        </span>
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t('dailyOrders.advButton')}</TooltipContent>
                        </Tooltip>
                    </div>
                    {/* Active advanced filters summary */}
                    {advancedFilters && (
                        <ActiveFilters
                            filters={advancedFilters}
                            menu={menu}
                            onEdit={() => setAdvancedOpen(true)}
                            onClear={onClearAdvanced}
                        />
                    )}
                </div>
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
            </div>

            <ScrollArea className="flex-1 h-full bg-background/60 pb-16 overflow-y-auto">
                <div className="p-4 space-y-3">
                    {orders.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8 select-none">
                            {loading ? t('dailyOrders.loading') : t('dailyOrders.noOrders')}
                        </div>
                    ) : (
                        <>
                            {orders.map((order) => (
                                <DailyOrderCard
                                    key={order.id}
                                    order={order}
                                    searchQuery={searchQuery}
                                    onViewDetail={() => onViewDetail(order.id)}
                                    onLoadToCart={() => onLoadToCart(order)}
                                    onCancelOrder={() => onCancelOrder(order.id)}
                                />
                            ))}
                            {showAllOrders && (
                                <p className="text-center text-xs text-muted-foreground pt-2 pb-1 select-none">
                                    {t('dailyOrders.last20Orders')}
                                </p>
                            )}
                        </>
                    )}
                </div>
            </ScrollArea>
        </aside>
    );
}

function ActiveFilters({
    filters,
    menu,
    onEdit,
    onClear,
}: {
    filters: AdvancedOrderFilters;
    menu: OrdersMenuCategory[];
    onEdit: () => void;
    onClear: () => void;
}) {
    const { t } = useTranslation();
    const statusLabels = useStatusLabels();
    const sortLabels = useSortLabels();

    const categoryNames = new Map(menu.map((c) => [c.id, c.name]));
    const foodNames = new Map(menu.flatMap((c) => c.foods.map((f) => [f.id, f.name] as const)));
    // IDs missing from the menu (deleted meanwhile) have no name to show
    const foods = filters.food.flatMap((id) => (foodNames.has(id) ? [{ id, name: foodNames.get(id)! }] : []));
    const categories = filters.category.flatMap((id) =>
        categoryNames.has(id) ? [{ id, name: categoryNames.get(id)! }] : [],
    );

    const chipClass =
        'inline-flex h-6 max-w-full cursor-pointer items-center gap-1 rounded-md border border-transparent bg-muted px-2 text-[11px] font-medium text-foreground/80 transition-colors hover:bg-muted/70 hover:text-foreground';
    const iconClass = 'h-3 w-3 shrink-0 text-muted-foreground';

    return (
        <div className="mt-3 flex items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap gap-1">
                {filters.displayCode && (
                    <button type="button" onClick={onEdit} className={chipClass}>
                        <Hash className={iconClass} />
                        <span className="font-mono">{filters.displayCode}</span>
                    </button>
                )}
                {filters.ticketNumber && (
                    <button type="button" onClick={onEdit} className={chipClass}>
                        <Ticket className={iconClass} />
                        <span className="font-mono">{filters.ticketNumber}</span>
                    </button>
                )}
                {filters.status.map((status) => {
                    const cfg = advancedStatusConfig[status];
                    const Icon = cfg.icon;
                    return (
                        <button
                            key={status}
                            type="button"
                            onClick={onEdit}
                            className={cn('inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-opacity hover:opacity-80', cfg.bgClass, cfg.colorClass)}
                        >
                            <Icon className="h-3 w-3 shrink-0" />
                            {statusLabels[status]}
                        </button>
                    );
                })}
                {categories.map((c) => (
                    <button key={c.id} type="button" onClick={onEdit} className={chipClass}>
                        <LayoutList className={iconClass} />
                        <span className="truncate">{c.name}</span>
                    </button>
                ))}
                {foods.map((f) => (
                    <button key={f.id} type="button" onClick={onEdit} className={chipClass}>
                        <UtensilsCrossed className={iconClass} />
                        <span className="truncate">{f.name}</span>
                    </button>
                ))}
                {filters.sortBy !== 'createdAt' && (
                    <button type="button" onClick={onEdit} className={chipClass}>
                        <ArrowDownWideNarrow className={iconClass} />
                        {sortLabels[filters.sortBy]}
                    </button>
                )}
                {filters.onlyDiscounted && (
                    <button type="button" onClick={onEdit} className={chipClass}>
                        <Tag className={iconClass} />
                        {t('dailyOrders.advDiscountedChip')}
                    </button>
                )}
            </div>
            <button
                type="button"
                onClick={onClear}
                title={t('dailyOrders.advClear')}
                aria-label={t('dailyOrders.advClear')}
                className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
                <X className="h-3 w-3" />
                {t('dailyOrders.advClearShort')}
            </button>
        </div>
    );
}
