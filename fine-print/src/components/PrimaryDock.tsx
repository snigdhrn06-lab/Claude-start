import { useEffect, type ReactNode } from 'react';
import { Button } from './Button';
import type { IconName } from './Icon';
import s from './PrimaryDock.module.css';

/**
 * The primary-button rule: one big marigold action, always in the same place
 * (bottom-right on desktop, full-width bottom on mobile). Enter triggers it.
 */
export function PrimaryDock({ label, onClick, disabled, hint, secondary, icon = 'arrowRight' }: { label: string; onClick: () => void; disabled?: boolean; hint?: ReactNode; secondary?: ReactNode; icon?: IconName }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing || disabled) return;
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, button, a, [role="radio"], [role="option"], [contenteditable="true"], [data-no-enter]')) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      onClick();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClick, disabled]);
  return (
    <div className={s.dock} role="region" aria-label="Next step">
      <div className={s.inner}>
        <div className={s.hint}>{hint}</div>
        <div className={s.actions}>
          {secondary}
          <Button variant="primary" size="lg" iconRight={icon} onClick={onClick} disabled={disabled} data-primary="true">{label}</Button>
        </div>
      </div>
    </div>
  );
}
