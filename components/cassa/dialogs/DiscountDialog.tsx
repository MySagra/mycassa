import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui/input-otp';
import { Spinner } from '@/components/ui/spinner';
import { REGEXP_ONLY_DIGITS_AND_CHARS } from 'input-otp';
import { CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { discountAmountSchema } from '@/lib/cassa/validations';
import { validateDiscountCode } from '@/actions/cashier';
import type { AppliedDiscountCode } from '@/lib/api-types';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/lib/contexts/SettingsContext';

// Discount codes are always XXXX-XXXX: the OTP input holds the 8 characters without the dash
const CODE_LENGTH = 8;

const toCode = (chars: string) => `${chars.slice(0, 4)}-${chars.slice(4)}`;
const toChars = (code: string) => code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, CODE_LENGTH);

type CodeState =
    | { status: 'idle' }
    | { status: 'validating' }
    | { status: 'valid'; discountCode: AppliedDiscountCode }
    | { status: 'invalid'; error: string };

interface DiscountDialogProps {
    open: boolean;
    currentDiscount: number;
    currentDiscountCode: AppliedDiscountCode | null;
    onClose: () => void;
    onApply: (amount: number, discountCode: AppliedDiscountCode | null) => void;
    /** Applies the code to the order as soon as it is validated (null removes it), without waiting for "Apply" */
    onCodeChange: (discountCode: AppliedDiscountCode | null) => void;
    onRemove: () => void;
}

export function DiscountDialog({ open, currentDiscount, currentDiscountCode, onClose, onApply, onCodeChange, onRemove }: DiscountDialogProps) {
    const [discountAmount, setDiscountAmount] = useState<string>('');
    const [validationError, setValidationError] = useState<string | undefined>();
    const [codeChars, setCodeChars] = useState('');
    const [codeState, setCodeState] = useState<CodeState>({ status: 'idle' });
    // Ignores the responses of codes changed while they were being validated
    const validationSeq = useRef(0);
    const { t } = useTranslation();
    const { formatPrice, currencySymbol } = useSettings();

    useEffect(() => {
        if (open) {
            setDiscountAmount('');
            setValidationError(undefined);
            validationSeq.current++;
            if (currentDiscountCode) {
                setCodeChars(toChars(currentDiscountCode.code));
                setCodeState({ status: 'valid', discountCode: currentDiscountCode });
            } else {
                setCodeChars('');
                setCodeState({ status: 'idle' });
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const codeErrorMessage = (status: number, message: string) => {
        if (status === 404) return t('discountDialog.codeNotFound');
        if (status === 409) return t('discountDialog.codeAlreadyRedeemed');
        if (status === 400) {
            if (/not active/i.test(message)) return t('discountDialog.codeInactive');
            if (/not valid yet/i.test(message)) return t('discountDialog.codeNotYetValid');
            if (/expired/i.test(message)) return t('discountDialog.codeExpired');
            return t('discountDialog.codeInvalid');
        }
        return message || t('discountDialog.codeValidationError');
    };

    const runValidation = async (chars: string) => {
        const seq = ++validationSeq.current;
        setCodeState({ status: 'validating' });
        try {
            const result = await validateDiscountCode(toCode(chars));
            if (seq !== validationSeq.current) return;
            if (!result.success) {
                setCodeState({ status: 'invalid', error: codeErrorMessage(result.status, result.error) });
                onCodeChange(null);
                return;
            }
            const { code, campaign } = result.data;
            const discountCode: AppliedDiscountCode = {
                code,
                campaignName: campaign.name,
                type: campaign.type,
                value: parseFloat(campaign.value),
            };
            setCodeState({ status: 'valid', discountCode });
            onCodeChange(discountCode);
        } catch {
            if (seq !== validationSeq.current) return;
            setCodeState({ status: 'invalid', error: t('discountDialog.codeValidationError') });
            onCodeChange(null);
        }
    };

    const handleCodeChange = (value: string) => {
        const chars = value.toUpperCase();
        setCodeChars(chars);
        if (chars.length === CODE_LENGTH) {
            runValidation(chars);
        } else {
            validationSeq.current++;
            setCodeState({ status: 'idle' });
            if (currentDiscountCode) onCodeChange(null);
        }
    };

    const validCode = codeState.status === 'valid' ? codeState.discountCode : null;

    const formatCodeValue = (code: AppliedDiscountCode) =>
        code.type === 'PERCENT' ? `${code.value}%` : formatPrice(code.value);

    const handleApply = () => {
        if (codeState.status === 'validating') return;
        if (codeChars.length > 0 && !validCode) {
            toast.error(codeState.status === 'invalid' ? codeState.error : t('discountDialog.codeIncomplete'));
            return;
        }

        let finalAmount = 0;
        if (discountAmount.trim()) {
            const result = discountAmountSchema.safeParse(discountAmount);

            if (!result.success) {
                setValidationError(result.error.issues[0].message);
                toast.error(result.error.issues[0].message);
                return;
            }

            setValidationError(undefined);
            // Not capped here: the cart limits it to its total, which can still change
            finalAmount = result.data;
        }

        onApply(finalAmount, validCode);
        onClose();

        if (validCode) {
            toast.success(t('discountDialog.toastCodeApplied', { code: validCode.code }));
        } else if (finalAmount > 0) {
            toast.success(t('discountDialog.toastApplied', { amount: formatPrice(finalAmount) }));
        }
    };

    const handleRemove = () => {
        onRemove();
        setDiscountAmount('');
        setCodeChars('');
        setCodeState({ status: 'idle' });
        onClose();
        toast.success(t('discountDialog.toastRemoved'));
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{t('discountDialog.title')}</DialogTitle>
                    <DialogDescription>
                        {t('discountDialog.description')}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="discountAmount">{t('discountDialog.discountLabel', { currency: currencySymbol })}</Label>
                        <div className="relative">
                            <Input
                                autoComplete='off'
                                id="discountAmount"
                                type="text"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={discountAmount}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    // Allow only numbers, dot, and comma
                                    if (value === '' || /^[0-9.,]*$/.test(value)) {
                                        // Check if it matches the pattern for valid amount
                                        if (value === '' || /^[0-9]{0,4}([.,][0-9]{0,2})?$/.test(value)) {
                                            setDiscountAmount(value);
                                            setValidationError(undefined);
                                        }
                                    }
                                }}
                                className={`text-right pr-8 ${validationError ? 'border-red-500' : ''}`}
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                {currencySymbol}
                            </span>
                        </div>
                        {validationError && (
                            <p className="text-xs text-red-500 mt-1">{validationError}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                            {t('discountDialog.maxDiscount', { amount: formatPrice(9999.99) })}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="discountCode">{t('discountDialog.codeLabel')}</Label>
                        {/* Centred code; the status icon sits beside it without shifting it */}
                        <div className="flex justify-center">
                            <div className="relative">
                                <InputOTP
                                    id="discountCode"
                                    maxLength={CODE_LENGTH}
                                    pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
                                    pasteTransformer={toChars}
                                    value={codeChars}
                                    onChange={handleCodeChange}
                                    autoComplete="off"
                                    inputMode="text"
                                >
                                    <InputOTPGroup>
                                        {[0, 1, 2, 3].map((i) => (
                                            <InputOTPSlot key={i} index={i} aria-invalid={codeState.status === 'invalid'} />
                                        ))}
                                    </InputOTPGroup>
                                    <InputOTPSeparator />
                                    <InputOTPGroup>
                                        {[4, 5, 6, 7].map((i) => (
                                            <InputOTPSlot key={i} index={i} aria-invalid={codeState.status === 'invalid'} />
                                        ))}
                                    </InputOTPGroup>
                                </InputOTP>
                                <div className="absolute left-full top-1/2 ml-3 -translate-y-1/2">
                                    {codeState.status === 'validating' && <Spinner className="text-muted-foreground" />}
                                    {codeState.status === 'valid' && <CheckCircle2 className="h-5 w-5 text-green-600" />}
                                    {codeState.status === 'invalid' && <XCircle className="h-5 w-5 text-red-500" />}
                                </div>
                            </div>
                        </div>
                        {codeState.status === 'invalid' && (
                            <p className="text-xs text-red-500">{codeState.error}</p>
                        )}
                        {validCode && (
                            <p className="text-xs text-green-600">
                                {t('discountDialog.codeValid', {
                                    campaign: validCode.campaignName,
                                    value: formatCodeValue(validCode),
                                })}
                            </p>
                        )}
                    </div>

                    {(currentDiscount > 0 || currentDiscountCode) && (
                        <div className="rounded-lg border bg-muted/50 p-3">
                            <p className="text-sm text-muted-foreground mb-1">{t('discountDialog.currentDiscount')}</p>
                            {currentDiscount > 0 && (
                                <p className="text-lg font-semibold text-amber-600">{formatPrice(currentDiscount)}</p>
                            )}
                            {currentDiscountCode && (
                                <p className="text-xs text-muted-foreground">
                                    {t('discountDialog.currentCode', {
                                        code: currentDiscountCode.code,
                                        value: formatCodeValue(currentDiscountCode),
                                    })}
                                </p>
                            )}
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <Button
                        variant="destructive"
                        className='cursor-pointer'
                        onClick={handleRemove}
                    >
                        {t('discountDialog.removeDiscount')}
                    </Button>
                    <Button
                        className="bg-amber-500 hover:bg-amber-600 cursor-pointer"
                        onClick={handleApply}
                        disabled={codeState.status === 'validating'}
                    >
                        {t('discountDialog.apply')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
