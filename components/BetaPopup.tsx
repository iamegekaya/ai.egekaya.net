"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/lib/LanguageContext";

const FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "textarea:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
].join(", ");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => !element.hasAttribute("hidden") && element.getAttribute("aria-hidden") !== "true"
    );
}

function subscribeToHydration() {
    return () => {};
}

export function BetaPopup() {
    const { t } = useLanguage();
    const isHydrated = useSyncExternalStore(
        subscribeToHydration,
        () => true,
        () => false
    );
    const [isOpen, setIsOpen] = useState(true);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);
    const titleId = useId();
    const descriptionId = useId();
    const portalNode = useMemo(() => {
        if (!isHydrated || typeof document === "undefined") {
            return null;
        }

        const nextPortalNode = document.createElement("div");
        nextPortalNode.setAttribute("data-modal-root", "beta-popup");
        return nextPortalNode;
    }, [isHydrated]);

    useEffect(() => {
        if (!isHydrated || !portalNode) {
            return;
        }

        document.body.appendChild(portalNode);

        return () => {
            portalNode.remove();
        };
    }, [isHydrated, portalNode]);

    useEffect(() => {
        if (!isHydrated || !isOpen || !portalNode) {
            return;
        }

        previouslyFocusedElementRef.current = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;

        const rafId = window.requestAnimationFrame(() => {
            closeButtonRef.current?.focus();
        });

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                setIsOpen(false);
                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const dialogElement = dialogRef.current;
            if (!dialogElement) {
                return;
            }

            const focusableElements = getFocusableElements(dialogElement);
            if (focusableElements.length === 0) {
                event.preventDefault();
                dialogElement.focus();
                return;
            }

            const firstFocusable = focusableElements[0];
            const lastFocusable = focusableElements[focusableElements.length - 1];
            const activeElement = document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

            if (!activeElement || !dialogElement.contains(activeElement)) {
                event.preventDefault();
                firstFocusable.focus();
                return;
            }

            if (event.shiftKey && activeElement === firstFocusable) {
                event.preventDefault();
                lastFocusable.focus();
                return;
            }

            if (!event.shiftKey && activeElement === lastFocusable) {
                event.preventDefault();
                firstFocusable.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            window.cancelAnimationFrame(rafId);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isHydrated, isOpen, portalNode]);

    useEffect(() => {
        if (isOpen) {
            return;
        }

        previouslyFocusedElementRef.current?.focus();
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || !portalNode) {
            return;
        }

        const { body } = document;
        const originalOverflow = body.style.overflow;
        const siblings = Array.from(body.children).filter((child) => child !== portalNode);
        const previousStates = siblings.map((element) => {
            const htmlElement = element as HTMLElement & { inert?: boolean };

            return {
                element: htmlElement,
                ariaHidden: htmlElement.getAttribute("aria-hidden"),
                inert: htmlElement.inert ?? false,
            };
        });

        body.style.overflow = "hidden";

        previousStates.forEach(({ element }) => {
            element.setAttribute("aria-hidden", "true");
            element.inert = true;
        });

        return () => {
            body.style.overflow = originalOverflow;

            previousStates.forEach(({ element, ariaHidden, inert }) => {
                if (ariaHidden === null) {
                    element.removeAttribute("aria-hidden");
                } else {
                    element.setAttribute("aria-hidden", ariaHidden);
                }

                element.inert = inert;
            });
        };
    }, [isOpen, portalNode]);

    if (!isHydrated || !portalNode) return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="beta-popup-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-[color:var(--overlay)] px-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            event.preventDefault();
                        }
                    }}
                >
                    <motion.div
                        ref={dialogRef}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.3 }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        aria-describedby={descriptionId}
                        tabIndex={-1}
                        className="ui-glass relative w-full max-w-md rounded-2xl p-6"
                    >
                        <div className="space-y-4">
                            <h2 id={titleId} className="text-xl font-semibold text-foreground">{t.popup.title}</h2>
                            <div id={descriptionId} className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                                <p>{t.popup.p1}</p>
                                <p>{t.popup.p2}</p>
                                <p>{t.popup.p3}</p>
                                <p>{t.popup.p4}</p>
                            </div>
                            <button
                                ref={closeButtonRef}
                                onClick={() => setIsOpen(false)}
                                className="mt-2 w-full rounded-xl bg-[var(--primary)] py-2.5 text-sm font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-90"
                            >
                                {t.popup.button}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        portalNode
    );
}
