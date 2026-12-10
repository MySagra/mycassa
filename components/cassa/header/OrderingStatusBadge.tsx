'use client';

import { Clock, Globe, Lock, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSettings } from '@/lib/contexts/SettingsContext';
import { cn } from '@/lib/utils';

/** Stile comune dei "chip" informativi dell'header: stessa altezza e raggio dei pulsanti. */
export const headerChipClass =
    'inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium select-none whitespace-nowrap';

/**
 * Chip informativo da mobile: solo icona, alto come i pulsanti dell'header.
 * Sul touch i tooltip non si aprono, quindi il testo compare toccandolo.
 */
export function HeaderInfoIcon({
    icon: Icon,
    tone,
    label,
    description,
}: {
    icon: LucideIcon;
    tone: string;
    label: string;
    description?: string;
}) {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={label}
                    className={cn(
                        'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border select-none transition-opacity active:opacity-70',
                        tone,
                    )}
                >
                    <Icon className="h-4 w-4" />
                </button>
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={8} className="w-64 space-y-1 p-3">
                <p className={cn('flex items-center gap-1.5 text-sm font-semibold', tone, 'border-0 bg-transparent')}>
                    <Icon className="h-4 w-4 shrink-0" />
                    {label}
                </p>
                {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </PopoverContent>
        </Popover>
    );
}

/**
 * Stato degli ordini dalla web app clienti, secondo `settings.ordering`:
 * - OPEN: nessun badge (sempre aperto)
 * - SCHEDULE: verde negli orari, ambra fuori orario
 * - CLOSED: badge "ordini online chiusi"
 * La cassa può sempre inviare ordini in ogni modalità.
 */
export function OrderingStatusBadge({ compact = false }: { compact?: boolean }) {
    const { t } = useTranslation();
    const { ordering } = useSettings();

    if (ordering.mode === 'OPEN') return null;

    const hours = { opensAt: ordering.opensAt ?? '', closesAt: ordering.closesAt ?? '' };

    let tone: string;
    let Icon = Clock;
    let label: string;
    let tooltip: string;

    if (ordering.mode === 'CLOSED') {
        tone = 'text-destructive bg-destructive/10 border-destructive/30';
        Icon = Lock;
        label = t('ordering.badgeClosed');
        tooltip = t('ordering.tooltipClosed');
    } else if (ordering.isOutsideSchedule) {
        tone = 'text-amber-600 dark:text-amber-500 bg-amber-500/10 border-amber-500/30';
        label = compact ? t('ordering.badgeOutsideShort') : t('ordering.badgeOutside', hours);
        tooltip = t('ordering.tooltipOutside', hours);
    } else {
        // In orario: su mobile non serve occupare spazio nell'header
        if (compact) return null;
        tone = 'text-green-600 dark:text-green-500 bg-green-500/10 border-green-500/30';
        Icon = Globe;
        label = t('ordering.badgeOpen', hours);
        tooltip = t('ordering.tooltipOpen', hours);
    }

    if (compact) {
        return <HeaderInfoIcon icon={Icon} tone={tone} label={label} description={tooltip} />;
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span className={cn(headerChipClass, tone)}>
                    <Icon className="h-4 w-4" />
                    {label}
                </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">{tooltip}</TooltipContent>
        </Tooltip>
    );
}
