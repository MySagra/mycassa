'use client';

import { useState, useCallback, useRef, useMemo } from 'react';
import type { ClosureRange } from '@/components/cassa/dialogs/GeneralClosureDialog';
import { Button } from '@/components/ui/button';
import { MobileUserMenu } from './MobileUserMenu';
import { AlertTriangle, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { openDrawer } from '@/actions/cashier';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api-error';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { useGuide } from '@/components/cassa/guide/GuideContext';
import { useSettings } from '@/lib/contexts/SettingsContext';
import { currencyIcon } from '@/components/cassa/header/CassaHeader';
import { HeaderInfoIcon, OrderingStatusBadge } from '@/components/cassa/header/OrderingStatusBadge';

interface MobileCassaHeaderProps {
    onLogout: () => void;
    onSettingsClick: () => void;
    theme: string | undefined;
    onThemeToggle: () => void;
    cashRegisterName?: string;
    cashRegisterId?: string;
    cashRegisterInvalid?: boolean;
    user?: { username: string; role: string };
    onGeneralClosure?: (range: ClosureRange) => void;
    onVerificaClick?: () => void;
}

const EASTER_EGG_CLICKS = 20;
const EASTER_EGG_LOGO = 'https://mymagri.altervista.org/magri.jpg';

export function MobileCassaHeader({
    onLogout,
    onSettingsClick,
    theme,
    onThemeToggle,
    cashRegisterName,
    cashRegisterId,
    cashRegisterInvalid,
    user,
    onGeneralClosure,
    onVerificaClick,
}: MobileCassaHeaderProps) {
    const { t } = useTranslation();
    const { openGuide } = useGuide();
    const { currency } = useSettings();
    const [logoClickCount, setLogoClickCount] = useState(0);
    const [isOpeningDrawer, setIsOpeningDrawer] = useState(false);
    const easterEggActive = logoClickCount >= EASTER_EGG_CLICKS;
    const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const drawerIcon = useMemo(() => currencyIcon(currency), [currency]);

    const handleLogoClick = useCallback(() => {
        setLogoClickCount((prev: number) => {
            const next = prev + 1;
            if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
            if (next < EASTER_EGG_CLICKS) {
                clickTimeoutRef.current = setTimeout(() => setLogoClickCount(0), 20000);
            }
            return next;
        });
    }, []);

    const handleOpenDrawer = useCallback(async () => {
        if (!cashRegisterId) {
            toast.error(t('toast.cashierNotSelected'));
            return;
        }

        setIsOpeningDrawer(true);
        try {
            const result = await openDrawer(cashRegisterId);
            if (!result.success) throw new ApiError(result.status ?? 0, result.error, (result as any).code);
            toast.success(t('toast.drawerOpened'));
        } catch (error: any) {
            if (error instanceof ApiError && error.isAuthError) {
                onLogout();
                return;
            }
            toast.error(error instanceof ApiError ? error.message : t('toast.drawerOpenError'));
        } finally {
            setIsOpeningDrawer(false);
        }
    }, [cashRegisterId, t]);

    return (
        <header className="fixed top-0 w-full border-b bg-card z-50">
            <div className="flex h-16 items-center justify-between gap-3 px-3">
                <div className="flex min-w-0 items-center gap-2">
                    <img
                        src={easterEggActive ? EASTER_EGG_LOGO : '/logo.svg'}
                        alt="Logo"
                        className="h-9 w-auto shrink-0 select-none cursor-pointer"
                        onClick={handleLogoClick}
                    />
                    {/* Status chips sit next to the logo, apart from the actions */}
                    <OrderingStatusBadge compact />
                    {cashRegisterInvalid && (
                        <HeaderInfoIcon
                            icon={AlertTriangle}
                            tone="text-destructive bg-destructive/10 border-destructive/30"
                            label={t('header.invalidCashRegister')}
                        />
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="outline"
                                size="icon"
                                className="cursor-pointer select-none"
                                onClick={handleOpenDrawer}
                                disabled={isOpeningDrawer}
                                aria-label={t('header.openDrawerButton')}
                            >
                                {drawerIcon}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            {t('header.openDrawerTooltip')}
                        </TooltipContent>
                    </Tooltip>
                    {onVerificaClick && (
                        <Button
                            variant="outline"
                            size="icon"
                            className="cursor-pointer select-none"
                            onClick={onVerificaClick}
                            aria-label={t('mobile.header.verifyOrder')}
                        >
                            <Search className="h-4 w-4" />
                        </Button>
                    )}
                    {user && (
                        <MobileUserMenu
                            user={user}
                            onLogout={onLogout}
                            onSettingsClick={onSettingsClick}
                            theme={theme}
                            onThemeToggle={onThemeToggle}
                            onGeneralClosure={onGeneralClosure}
                            onOpenGuide={openGuide}
                            cashRegisterName={cashRegisterName}
                            cashRegisterInvalid={cashRegisterInvalid}
                        />
                    )}
                </div>
            </div>
        </header>
    );
}
