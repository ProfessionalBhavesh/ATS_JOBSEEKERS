import { cn } from '../lib/utils';
import { navigate } from '../lib/navigation';

export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={cn('brand-mark', className)}
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="currentColor" />
      <path
        d="M11.5 12h11A5.5 5.5 0 0 1 28 17.5V29H17a5.5 5.5 0 0 1-5.5-5.5V12Z"
        className="brand-mark-line"
        strokeWidth="2"
      />
      <path
        d="M17 19h6m-6 5h4M27 9v7m-3.5-3.5h7"
        className="brand-mark-line"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Brand({
  inverse = false,
  compact = false,
  className = '',
}: {
  inverse?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <a
      href="#/"
      className={cn('brand', inverse && 'brand-inverse', compact && 'brand-compact', className)}
      aria-label="ATS Buddy home"
      onClick={(event) => {
        event.preventDefault();
        navigate('/');
      }}
    >
      <BrandMark />
      <span className="brand-name">
        ats buddy<span className="brand-period">.</span>
      </span>
    </a>
  );
}
