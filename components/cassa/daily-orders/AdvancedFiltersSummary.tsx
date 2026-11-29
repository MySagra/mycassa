'use client';

import { ArrowDownWideNarrow, Hash, LayoutList, Tag, Ticket, UtensilsCrossed, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AdvancedOrderFilters, OrdersMenuCategory } from '@/lib/cassa/advanced-filters';
import { advancedStatusConfig, useSortLabels, useStatusLabels } from './DailyOrdersAdvancedSearchDialog';

/** Chips of the applied advanced filters: tap one to edit them, or clear them all. */
export function AdvancedFiltersSummary({
    filters,
    menu,
    onEdit,
    onClear,
    className,
}: {
    className?: string;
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
        <div className={cn('flex items-start gap-2', className)}>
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
