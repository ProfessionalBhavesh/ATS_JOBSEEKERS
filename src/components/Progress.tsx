import { Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { navigate } from '../lib/navigation';

export function Progress({ step }: { step: 1 | 2 }) {
  const steps = ['Your resume', 'Target role', 'Your insights'];
  return (
    <nav className="onboarding-progress" aria-label="Analysis progress">
      <ol>
        {steps.map((label, index) => (
          <li
            key={label}
            className={cn(index + 1 === step && 'current', index + 1 < step && 'complete')}
            aria-current={index + 1 === step ? 'step' : undefined}
          >
            {index + 1 < step ? (
              <button onClick={() => navigate('/upload')} aria-label="Back to your resume">
                <span className="step-number">
                  <Check size={12} />
                </span>
                <span>{label}</span>
              </button>
            ) : (
              <>
                <span className="step-number">0{index + 1}</span>
                <span>{label}</span>
              </>
            )}
            {index < 2 && <span className="step-line" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}
