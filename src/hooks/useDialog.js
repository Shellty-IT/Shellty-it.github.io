import { useEffect, useLayoutEffect } from 'react';
import { setPageFrozen } from '../background/backgroundPause';

const FOCUSABLE = 'button, a[href], iframe, input, textarea, select, [tabindex]';
const dialogs = [];
const inertElements = new Set();

function updateInertBackground() {
    const topDialog = dialogs.at(-1)?.element;
    for (const element of inertElements) element.removeAttribute('inert');
    inertElements.clear();
    if (!topDialog) return;
    for (const element of document.body.children) {
        if (element.contains(topDialog) || element.hasAttribute('inert')) continue;
        element.setAttribute('inert', '');
        inertElements.add(element);
    }
}

function useDialogKeys(dialogRef, onClose, enabled) {
    useEffect(() => {
        if (!enabled) return undefined;

        const handleKeyDown = (event) => {
            const dialog = dialogRef.current;
            if (!dialog || dialogs.at(-1)?.element !== dialog || event.defaultPrevented) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
                return;
            }
            if (event.key !== 'Tab') return;
            const focusables = [...dialog.querySelectorAll(FOCUSABLE)].filter(
                element => element.tabIndex >= 0 && !element.matches(':disabled')
                    && !element.closest('[hidden], [inert], [aria-hidden="true"]')
                    && getComputedStyle(element).visibility === 'visible'
            );
            if (!focusables.length) {
                event.preventDefault();
                return;
            }
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const focused = document.activeElement;
            if (event.shiftKey && (focused === first || focused === dialog || !dialog.contains(focused))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (focused === last || !dialog.contains(focused))) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [dialogRef, onClose, enabled]);
}

export function useDialog(
    dialogRef, onClose, { initialFocusRef, returnFocusRef, parentRef, enabled = true } = {}
) {
    useLayoutEffect(() => {
        if (!enabled) return undefined;
        const dialog = dialogRef.current;
        const previouslyFocused = returnFocusRef?.current ?? document.activeElement;
        const entry = { element: dialog, parent: parentRef?.current };
        const childIndex = dialogs.findIndex(item => item.parent === dialog);
        dialogs.splice(childIndex === -1 ? dialogs.length : childIndex, 0, entry);
        updateInertBackground();
        setPageFrozen(true);
        if (dialogs.at(-1) === entry && !dialog.contains(document.activeElement)) {
            (initialFocusRef?.current ?? dialog).focus();
        }
        return () => {
            const wasTop = dialogs.at(-1) === entry;
            dialogs.splice(dialogs.indexOf(entry), 1);
            updateInertBackground();
            setPageFrozen(false);
            if (!wasTop) return;
            if (previouslyFocused?.isConnected && !previouslyFocused.closest('[inert]')) {
                previouslyFocused.focus({ preventScroll: true });
                return;
            }
            dialogs.at(-1)?.element.focus({ preventScroll: true });
        };
    }, [dialogRef, enabled, initialFocusRef, parentRef, returnFocusRef]);

    useDialogKeys(dialogRef, onClose, enabled);
}
