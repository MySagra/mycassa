'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { it as itLocale } from 'date-fns/locale';
import { AlertTriangle, CalendarIcon, Clock } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/** Range sent to the backend; undefined = standard daily closure (from 7:00 to now). */
export type ClosureRange = { from: string; to: string } | undefined;

interface GeneralClosureDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (range: ClosureRange) => void;
}

// Same cut-off the backend uses for the daily closure
const DAY_START_HOUR = 7;

/** "YYYY-MM-DDTHH:mm" in the device's local time. */
function toLocalInput(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseLocalInput(value: string): Date {
    const [date, time = '00:00'] = value.split('T');
    const [y, m, d] = date.split('-').map(Number);
    const [h, min] = time.split(':').map(Number);
    return new Date(y, m - 1, d, h, min);
}

/** Standard daily closure: from 7:00 (of yesterday if it is not 7:00 yet) until now. */
function defaultRange(now = new Date()) {
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), DAY_START_HOUR, 0);
    if (now.getHours() < DAY_START_HOUR) from.setDate(from.getDate() - 1);
    return { from: toLocalInput(from), to: toLocalInput(now) };
}

export function GeneralClosureDialog({ open, onOpenChange, onConfirm }: GeneralClosureDialogProps) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                {/* Mounted only while open: the standard times are recomputed on every opening */}
                {open && (
                    <ClosureForm
                        onConfirm={(range) => {
                            onOpenChange(false);
                            onConfirm(range);
                        }}
                    />
                )}
            </AlertDialogContent>
        </AlertDialog>
    );
}

function ClosureForm({ onConfirm }: { onConfirm: (range: ClosureRange) => void }) {
    const { t } = useTranslation();
    const [defaults, setDefaults] = useState(defaultRange);
    const [from, setFrom] = useState(defaults.from);
    const [to, setTo] = useState(defaults.to);
    // "Giornata" = standard daily closure, "Intervallo" = custom range
    const [period, setPeriod] = useState<'daily' | 'custom'>('daily');
    const custom = period === 'custom';

    const isDefault = from === defaults.from && to === defaults.to;
    const fromDate = parseLocalInput(from);
    const toDate = parseLocalInput(to);
    const rangeError = custom && fromDate >= toDate ? t('header.closureRangeError') : null;

    const selectPeriod = (next: 'daily' | 'custom') => {
        if (next === period) return;
        // Both ways start again from the standard times, recomputed now
        const range = defaultRange();
        setDefaults(range);
        setFrom(range.from);
        setTo(range.to);
        setPeriod(next);
    };

    return (
        <>
            <AlertDialogHeader>
                <AlertDialogTitle>{t('header.closureConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>{t('header.closureConfirmDesc')}</AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    {t('header.closurePeriod')}
                </p>
                <div
                    role="radiogroup"
                    aria-label={t('header.closurePeriod')}
                    className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
                >
                    {(
                        [
                            { value: 'daily', label: t('header.closurePeriodDaily') },
                            { value: 'custom', label: t('header.closurePeriodCustom') },
                        ] as const
                    ).map((p) => {
                        const active = period === p.value;
                        return (
                            <button
                                key={p.value}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => selectPeriod(p.value)}
                                className={cn(
                                    'flex h-10 cursor-pointer items-center justify-center rounded-md px-2 text-sm font-medium transition-colors',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                    active
                                        ? 'bg-background text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {p.label}
                            </button>
                        );
                    })}
                </div>

                {custom ? (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                        <div className={cn('divide-y rounded-lg border', rangeError && 'border-destructive/50')}>
                            <DateTimeRow
                                id="closure-from"
                                label={t('header.closureFrom')}
                                value={from}
                                invalid={!!rangeError}
                                onChange={setFrom}
                            />
                            <DateTimeRow
                                id="closure-to"
                                label={t('header.closureTo')}
                                value={to}
                                invalid={!!rangeError}
                                onChange={setTo}
                            />
                        </div>
                        {rangeError ? (
                            <p className="text-xs text-destructive">{rangeError}</p>
                        ) : (
                            <p className="text-xs text-muted-foreground">{t('header.closureCustomNote')}</p>
                        )}
                    </div>
                ) : (
                    <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-700 animate-in fade-in dark:text-amber-400">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <p>{t('header.closurePeriodNote')}</p>
                    </div>
                )}
            </div>

            <AlertDialogFooter>
                <AlertDialogCancel className="cursor-pointer">{t('header.cancel')}</AlertDialogCancel>
                <AlertDialogAction
                    className="cursor-pointer"
                    disabled={!!rangeError}
                    onClick={(e) => {
                        e.preventDefault();
                        if (rangeError) return;
                        // Untouched standard times: let the backend compute them, so "to" is the moment of printing
                        onConfirm(!custom || isDefault ? undefined : { from: fromDate.toISOString(), to: toDate.toISOString() });
                    }}
                >
                    {t('header.confirm')}
                </AlertDialogAction>
            </AlertDialogFooter>
        </>
    );
}

function DateTimeRow({
    id,
    label,
    value,
    invalid,
    onChange,
}: {
    id: string;
    label: string;
    value: string;
    invalid?: boolean;
    onChange: (value: string) => void;
}) {
    const { i18n } = useTranslation();
    const [open, setOpen] = useState(false);
    const isIt = (i18n.language ?? 'it').startsWith('it');
    const [date, time] = value.split('T');
    const day = parseLocalInput(value);
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateLabel = `${pad(day.getDate())}/${pad(day.getMonth() + 1)}/${day.getFullYear()}`;

    return (
        <div className="flex items-center gap-3 px-3 py-2.5">
            <Label htmlFor={id} className="w-8 shrink-0 text-sm font-semibold">
                {label}
            </Label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        id={id}
                        type="button"
                        variant="outline"
                        aria-invalid={invalid}
                        className="h-10 min-w-0 flex-1 cursor-pointer justify-start gap-2 px-3 font-normal tabular-nums"
                    >
                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                        {dateLabel}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        locale={isIt ? itLocale : undefined}
                        selected={day}
                        defaultMonth={day}
                        onSelect={(d) => {
                            if (!d) return;
                            onChange(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${time}`);
                            setOpen(false);
                        }}
                    />
                </PopoverContent>
            </Popover>
            <div className="relative shrink-0">
                <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    type="time"
                    aria-label={label}
                    aria-invalid={invalid}
                    value={time}
                    onChange={(e) => e.target.value && onChange(`${date}T${e.target.value}`)}
                    // Native picker icon hidden: the clock on the left takes its place
                    className="h-10 w-28 pl-9 tabular-nums [&::-webkit-calendar-picker-indicator]:hidden"
                />
            </div>
        </div>
    );
}
