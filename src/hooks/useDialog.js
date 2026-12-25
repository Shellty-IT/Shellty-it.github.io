import { useEffect } from 'react';
import { setPageFrozen } from '../background/backgroundPause';

const FOCUSABLE = 'button:not([disabled]), [href], iframe, input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';

export function useDialogKeys(dialogRef, onClose, active = true) {
    useEffect(() => {
        if (!active) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
                return;
            }
            if (event.key !== 'Tab') return;
            const dialog = dialogRef.current;
            const focusables = dialog?.querySelectorAll(FOCUSABLE);
            if (!focusables?.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const focused = document.activeElement;
            if (event.shiftKey && (focused === first || focused === dialog)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && focused === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [dialogRef, onClose, active]);
}

export function useDialog(dialogRef, onClose, { initialFocusRef, active = true } = {}) {
    useEffect(() => {
        setPageFrozen(true);
        return () => setPageFrozen(false);
    }, []);

    useEffect(() => {
        if (!initialFocusRef) return undefined;
        const previouslyFocused = document.activeElement;
        initialFocusRef.current?.focus();
        return () => previouslyFocused?.focus();
    }, [initialFocusRef]);

    useDialogKeys(dialogRef, onClose, active);
}
