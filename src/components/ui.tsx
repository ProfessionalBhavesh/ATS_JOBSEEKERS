import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowRight, Check, CircleHelp, Info, LoaderCircle, Minus, X } from 'lucide-react';
import { cn } from '../lib/utils';
import type { SkillStatus } from '../types';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'cream';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: ReactNode;
}
export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  children,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={cn('button', `button-${variant}`, `button-${size}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <LoaderCircle size={16} className="spin" />}
      {children}
    </button>
  );
}

export function InfoTip({
  children,
  label = 'More information',
}: {
  children: ReactNode;
  label?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const tooltip = useRef<HTMLSpanElement>(null);

  const positionTooltip = useCallback(() => {
    if (!anchor.current || !tooltip.current) return;
    const rect = anchor.current.getBoundingClientRect();
    const bounds = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    let parent = anchor.current.parentElement;
    while (parent && parent !== document.body) {
      const style = getComputedStyle(parent);
      const parentRect = parent.getBoundingClientRect();
      if (/auto|scroll|hidden|clip/.test(style.overflowX)) {
        bounds.left = Math.max(bounds.left, parentRect.left);
        bounds.right = Math.min(bounds.right, parentRect.right);
      }
      if (/auto|scroll|hidden|clip/.test(style.overflowY)) {
        bounds.top = Math.max(bounds.top, parentRect.top);
        bounds.bottom = Math.min(bounds.bottom, parentRect.bottom);
      }
      parent = parent.parentElement;
    }
    const canvas = anchor.current.closest('.workspace-main');
    const header = canvas?.querySelector('.workspace-header');
    if (header && !anchor.current.closest('.workspace-header')) {
      bounds.top = Math.max(bounds.top, header.getBoundingClientRect().bottom);
    }
    const width = Math.min(256, Math.max(120, bounds.right - bounds.left - 24));
    tooltip.current.style.width = `${width}px`;
    const height = tooltip.current.offsetHeight;
    const left = Math.max(
      bounds.left + 12,
      Math.min(rect.left + rect.width / 2 - width / 2, bounds.right - width - 12),
    );
    let top = rect.bottom + 8;
    if (top + height > bounds.bottom - 12) top = rect.top - height - 8;
    top = Math.max(bounds.top + 12, Math.min(top, bounds.bottom - height - 12));
    Object.assign(tooltip.current.style, {
      left: `${left - rect.left}px`,
      right: 'auto',
      top: `${top - rect.top}px`,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    positionTooltip();
    window.addEventListener('resize', positionTooltip);
    window.addEventListener('scroll', positionTooltip, true);
    return () => {
      window.removeEventListener('resize', positionTooltip);
      window.removeEventListener('scroll', positionTooltip, true);
    };
  }, [open, positionTooltip]);

  return (
    <span
      ref={anchor}
      className={cn('info-tip', open && 'is-open')}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        if (!anchor.current?.contains(document.activeElement)) setOpen(false);
      }}
    >
      <button
        type="button"
        className="info-button"
        aria-label={label}
        aria-describedby={id}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          }
        }}
      >
        <Info size={14} />
      </button>
      <span ref={tooltip} role="tooltip" className="tooltip-content" id={id}>
        {children}
      </span>
    </span>
  );
}

export function StatusBadge({ status, short = false }: { status: SkillStatus; short?: boolean }) {
  const Icon = status === 'matched' ? Check : status === 'partial' ? Minus : X;
  return (
    <span className={cn('status-badge', `status-${status}`)}>
      <Icon size={12} strokeWidth={2} />
      {status === 'matched'
        ? 'Matched'
        : status === 'partial'
          ? short
            ? 'Partial'
            : 'Partially matched'
          : 'Missing'}
    </span>
  );
}

export function Modal({
  children,
  title,
  onClose,
  className = '',
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog?.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog?.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={cn('modal', className)}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-inner">
        <div className="modal-heading">
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('empty-state', className)}>
      <div className="empty-icon">{icon || <CircleHelp size={24} />}</div>
      <h3>{title}</h3>
      <div className="empty-description">{children}</div>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function TextLink({
  children,
  onClick,
  arrow = true,
  className = '',
}: {
  children: ReactNode;
  onClick: () => void;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <button type="button" className={cn('text-link', className)} onClick={onClick}>
      {children}
      {arrow && <ArrowRight size={15} />}
    </button>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}
