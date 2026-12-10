'use client';

import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Activity,
    ArrowDownWideNarrow,
    Check,
    CircleCheck,
    Clock,
    GitMerge,
    Hash,
    LayoutList,
    PackageCheck,
    PlusIcon,
    RotateCcw,
    SearchIcon,
    ShoppingBag,
    SlidersHorizontal,
    Tag,
    Ticket,
    UtensilsCrossed,
    X,
    XIcon,
    type LucideIcon,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import {
    EMPTY_ADVANCED_FILTERS,
    ORDER_STATUSES,
    type AdvancedOrderFilters,
    type OrderStatusFilter,
    type OrdersMenuCategory,
    type OrdersSortBy,
} from '@/lib/cassa/advanced-filters';

// Same status palette as the admin panel's orders section
export const advancedStatusConfig: Record<OrderStatusFilter, { icon: LucideIcon; colorClass: string; bgClass: string }> = {
    PENDING: { icon: Clock, colorClass: 'text-yellow-600 dark:text-yellow-400', bgClass: 'bg-yellow-500/10 border-yellow-500/30' },
    CONFIRMED: { icon: CircleCheck, colorClass: 'text-primary', bgClass: 'bg-primary/10 border-primary/30' },
    COMPLETED: { icon: PackageCheck, colorClass: 'text-green-600 dark:text-green-400', bgClass: 'bg-green-500/10 border-green-500/30' },
    PICKED_UP: { icon: ShoppingBag, colorClass: 'text-green-700 dark:text-green-500', bgClass: 'bg-green-600/10 border-green-600/30' },
    CANCELLED: { icon: XIcon, colorClass: 'text-destructive', bgClass: 'bg-destructive/10 border-destructive/30' },
    PARTIAL: { icon: GitMerge, colorClass: 'text-orange-600 dark:text-orange-400', bgClass: 'bg-orange-500/10 border-orange-500/30' },
};

export function useStatusLabels(): Record<OrderStatusFilter, string> {
    const { t } = useTranslation();
    return {
        PENDING: t('dailyOrderCard.statusPending'),
        CONFIRMED: t('dailyOrderCard.statusConfirmed'),
        PARTIAL: t('orderStationStatus.partial'),
        COMPLETED: t('dailyOrderCard.statusCompleted'),
        PICKED_UP: t('dailyOrderCard.statusPickedUp'),
        CANCELLED: t('dailyOrderCard.statusCancelled'),
    };
}

export function useSortLabels(): Record<OrdersSortBy, string> {
    const { t } = useTranslation();
    return {
        createdAt: t('dailyOrders.advSortCreatedAt'),
        confirmedAt: t('dailyOrders.advSortConfirmedAt'),
        completedAt: t('dailyOrders.advSortCompletedAt'),
    };
}

interface DailyOrdersAdvancedSearchDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    filters: AdvancedOrderFilters;
    menu: OrdersMenuCategory[];
    onApply: (filters: AdvancedOrderFilters) => void;
}

export function DailyOrdersAdvancedSearchDialog({ open, onOpenChange, filters, menu, onApply }: DailyOrdersAdvancedSearchDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
                {/* Content unmounts on close, so the form restarts from the last applied filters */}
                <AdvancedSearchForm
                    initial={filters}
                    menu={menu}
                    onApply={(f) => {
                        onApply(f);
                        onOpenChange(false);
                    }}
                    onCancel={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    );
}

function AdvancedSearchForm({
    initial,
    menu,
    onApply,
    onCancel,
}: {
    initial: AdvancedOrderFilters;
    menu: OrdersMenuCategory[];
    onApply: (filters: AdvancedOrderFilters) => void;
    onCancel: () => void;
}) {
    const { t } = useTranslation();
    const statusLabels = useStatusLabels();
    const sortLabels = useSortLabels();
    const [draft, setDraft] = useState<AdvancedOrderFilters>(initial);

    const update = <K extends keyof AdvancedOrderFilters>(key: K, value: AdvancedOrderFilters[K]) =>
        setDraft((prev) => ({ ...prev, [key]: value }));

    const toggleStatus = (status: OrderStatusFilter) =>
        update(
            'status',
            draft.status.includes(status) ? draft.status.filter((s) => s !== status) : [...draft.status, status],
        );

    const code = draft.displayCode.trim();
    const codeInvalid = code.length > 0 && (code.length < 3 || code.length > 5);
    const ticket = draft.ticketNumber.trim();
    const ticketInvalid = ticket.length > 0 && !/^[1-9]\d*$/.test(ticket);
    const canSubmit = !codeInvalid && !ticketInvalid;

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!canSubmit) return;
        onApply({ ...draft, displayCode: code.toUpperCase(), ticketNumber: ticket });
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <DialogHeader className="flex-row items-start gap-3 space-y-0 text-left">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <SlidersHorizontal className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                    <DialogTitle>{t('dailyOrders.advTitle')}</DialogTitle>
                    <DialogDescription>{t('dailyOrders.advDescription')}</DialogDescription>
                </div>
            </DialogHeader>

            {/* Code + ticket */}
            <div className="grid grid-cols-2 gap-3">
                <Field icon={<Hash className="h-3 w-3" />} label={t('dailyOrders.advCode')} htmlFor="adv-code">
                    <Input
                        id="adv-code"
                        autoComplete="off"
                        value={draft.displayCode}
                        onChange={(e) => update('displayCode', e.target.value.toUpperCase())}
                        maxLength={5}
                        placeholder="AB00"
                        aria-invalid={codeInvalid}
                        className="h-10 px-3 font-mono uppercase tracking-wider placeholder:text-muted-foreground/40"
                    />
                    {codeInvalid && <p className="text-xs text-destructive">{t('dailyOrders.advCodeInvalid')}</p>}
                </Field>
                <Field icon={<Ticket className="h-3 w-3" />} label={t('dailyOrders.advTicket')} htmlFor="adv-ticket">
                        <Input
                            id="adv-ticket"
                            autoComplete="off"
                            inputMode="numeric"
                            value={draft.ticketNumber}
                            onChange={(e) => update('ticketNumber', e.target.value.replace(/\D/g, ''))}
                            placeholder="000"
                            aria-invalid={ticketInvalid}
                            className="h-10 px-3 font-mono tracking-wider placeholder:text-muted-foreground/40"
                        />
                        {ticketInvalid && <p className="text-xs text-destructive">{t('dailyOrders.advTicketInvalid')}</p>}
                    </Field>
            </div>

            {/* Status (multi) */}
            <Field icon={<Activity className="h-3 w-3" />} label={t('dailyOrders.advStatus')}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {ORDER_STATUSES.map((status) => {
                        const cfg = advancedStatusConfig[status];
                        const Icon = cfg.icon;
                        const active = draft.status.includes(status);
                        return (
                            <button
                                key={status}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggleStatus(status)}
                                className={cn(
                                    'flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                    active
                                        ? cn(cfg.bgClass, cfg.colorClass)
                                        : 'border-border text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                                )}
                            >
                                {active ? (
                                    <Check className="h-3.5 w-3.5 shrink-0" />
                                ) : (
                                    <Icon className={cn('h-3.5 w-3.5 shrink-0', cfg.colorClass)} />
                                )}
                                <span className="truncate">{statusLabels[status]}</span>
                            </button>
                        );
                    })}
                </div>
                {draft.status.length === 0 && (
                    <p className="text-xs text-muted-foreground">{t('dailyOrders.advStatusHint')}</p>
                )}
            </Field>

            {/* Contained foods / categories */}
            <Field icon={<UtensilsCrossed className="h-3 w-3" />} label={t('dailyOrders.advContains')}>
                <ContainsPicker
                    menu={menu}
                    food={draft.food}
                    category={draft.category}
                    onChange={(food, category) => setDraft((prev) => ({ ...prev, food, category }))}
                />
                {draft.food.length > 0 && draft.category.length > 0 && (
                    <p className="text-xs text-muted-foreground">{t('dailyOrders.advContainsBothHint')}</p>
                )}
            </Field>

            {/* Sort */}
            <Field icon={<ArrowDownWideNarrow className="h-3 w-3" />} label={t('dailyOrders.advSortBy')}>
                <Select value={draft.sortBy} onValueChange={(v) => update('sortBy', v as OrdersSortBy)}>
                    <SelectTrigger className="w-full cursor-pointer px-3 data-[size=default]:h-10">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="p-1.5">
                        {(Object.keys(sortLabels) as OrdersSortBy[]).map((key) => (
                            <SelectItem key={key} value={key} className="py-2.5 pl-3">
                                {sortLabels[key]}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </Field>

            {/* Only discounted */}
            <label
                htmlFor="adv-discounted"
                className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors',
                    draft.onlyDiscounted ? 'border-primary/40 bg-primary/5' : 'hover:bg-muted/40',
                )}
            >
                <div
                    className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors',
                        draft.onlyDiscounted ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
                    )}
                >
                    <Tag className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-tight">{t('dailyOrders.advOnlyDiscounted')}</p>
                    <p className="text-xs text-muted-foreground">{t('dailyOrders.advOnlyDiscountedHint')}</p>
                </div>
                <Switch
                    id="adv-discounted"
                    checked={draft.onlyDiscounted}
                    onCheckedChange={(v) => update('onlyDiscounted', v)}
                />
            </label>

            <DialogFooter className="flex-row items-center gap-2 sm:justify-between">
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDraft(EMPTY_ADVANCED_FILTERS)}
                    className="mr-auto cursor-pointer gap-2 text-muted-foreground"
                >
                    <RotateCcw className="h-4 w-4" />
                    {t('dailyOrders.advReset')}
                </Button>
                <Button type="button" variant="outline" onClick={onCancel} className="h-9 cursor-pointer px-4">
                    {t('dailyOrders.advCancel')}
                </Button>
                <Button type="submit" disabled={!canSubmit} className="h-9 cursor-pointer gap-2 px-4">
                    <SearchIcon className="h-4 w-4" />
                    {t('dailyOrders.advSubmit')}
                </Button>
            </DialogFooter>
        </form>
    );
}

function ContainsPicker({
    menu,
    food,
    category,
    onChange,
}: {
    menu: OrdersMenuCategory[];
    food: string[];
    category: string[];
    onChange: (food: string[], category: string[]) => void;
}) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    const toggle = (list: string[], id: string) =>
        list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

    // Picking a category drops its single foods: they are already included
    function toggleCategory(c: OrdersMenuCategory) {
        if (category.includes(c.id)) {
            onChange(food, toggle(category, c.id));
        } else {
            const own = new Set(c.foods.map((f) => f.id));
            onChange(food.filter((id) => !own.has(id)), [...category, c.id]);
        }
    }

    // The trailing check of CommandItem is replaced by the checkbox on the left
    const itemClass = 'gap-2.5 py-2 [&>svg:last-child]:hidden';

    const selectedCategories = menu.filter((c) => category.includes(c.id));
    const selectedFoods = menu.flatMap((c) => c.foods).filter((f) => food.includes(f.id));

    const chipClass =
        'inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border bg-muted/40 pl-2.5 pr-1 text-xs font-medium';

    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {selectedCategories.map((c) => (
                <span key={c.id} className={chipClass}>
                    <LayoutList className="h-3 w-3 shrink-0 text-muted-foreground" />
                    <span className="truncate">{c.name}</span>
                    <RemoveChip
                        label={t('dailyOrders.advContainsRemove', { name: c.name })}
                        onClick={() => onChange(food, toggle(category, c.id))}
                    />
                </span>
            ))}
            {selectedFoods.map((f) => (
                <span key={f.id} className={chipClass}>
                    <UtensilsCrossed className="h-3 w-3 shrink-0 text-muted-foreground" />
                    <span className="truncate">{f.name}</span>
                    <RemoveChip
                        label={t('dailyOrders.advContainsRemove', { name: f.name })}
                        onClick={() => onChange(toggle(food, f.id), category)}
                    />
                </span>
            ))}
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button type="button" variant="outline" className="h-8 cursor-pointer border-dashed text-xs" disabled={menu.length === 0}>
                        <PlusIcon className="h-3.5 w-3.5" />
                        {t('dailyOrders.advContainsAdd')}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0" align="start">
                    <Command>
                        <CommandInput placeholder={t('dailyOrders.advContainsSearch')} />
                        <CommandList className="max-h-80">
                            <CommandEmpty>{t('dailyOrders.advContainsEmpty')}</CommandEmpty>
                            {menu.map((c, i) => {
                                const categoryChecked = category.includes(c.id);
                                return (
                                    <Fragment key={c.id}>
                                        {i > 0 && <CommandSeparator className="my-1" />}
                                        <CommandGroup className="p-0">
                                            {/* The category name is in every value: searching it keeps the whole group */}
                                            <CommandItem
                                                value={`${c.name} ${c.id}`}
                                                onSelect={() => toggleCategory(c)}
                                                className={itemClass}
                                            >
                                                <CheckBox checked={categoryChecked} />
                                                <span className="flex-1 truncate font-semibold">{c.name}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {categoryChecked
                                                        ? t('dailyOrders.advContainsWholeCategory')
                                                        : c.foods.length === 1
                                                            ? t('dailyOrders.advContainsFoodOne')
                                                            : t('dailyOrders.advContainsFoodCount', { n: c.foods.length })}
                                                </span>
                                            </CommandItem>
                                            {c.foods.map((f) => (
                                                <CommandItem
                                                    key={f.id}
                                                    value={`${f.name} ${c.name} ${f.id}`}
                                                    // the whole category is already in: its foods come with it
                                                    disabled={categoryChecked}
                                                    onSelect={() => onChange(toggle(food, f.id), category)}
                                                    className={cn(itemClass, 'pl-8')}
                                                >
                                                    <CheckBox checked={categoryChecked || food.includes(f.id)} />
                                                    <span className="flex-1 truncate">{f.name}</span>
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </Fragment>
                                );
                            })}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
    );
}

function CheckBox({ checked }: { checked: boolean }) {
    return (
        <span
            aria-hidden
            className={cn(
                'flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input',
            )}
        >
            {checked && <Check className="size-3" strokeWidth={3} />}
        </span>
    );
}

function RemoveChip({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <X className="h-3 w-3" />
        </button>
    );
}

function Field({
    icon,
    label,
    htmlFor,
    children,
}: {
    icon: React.ReactNode;
    label: string;
    htmlFor?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-2">
            <Label
                htmlFor={htmlFor}
                className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
            >
                {icon}
                {label}
            </Label>
            {children}
        </div>
    );
}
