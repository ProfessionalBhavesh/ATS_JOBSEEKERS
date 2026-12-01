import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

export interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  icon?: ReactNode;
  placeholder?: string;
  className?: string;
  menuClassName?: string;
  buttonClassName?: string;
  align?: 'left' | 'right';
  'aria-label'?: string;
  id?: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  icon,
  placeholder = 'Select an option',
  className,
  menuClassName,
  buttonClassName,
  align = 'right',
  'aria-label': ariaLabel,
  id,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Sync focused index when opening
  useEffect(() => {
    if (isOpen) {
      const idx = options.findIndex((opt) => opt.value === value);
      setFocusedIndex(idx >= 0 ? idx : 0);
    }
  }, [isOpen, options, value]);

  // Keyboard navigation
  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setFocusedIndex((prev) => {
        const next = prev + delta;
        if (next < 0) return options.length - 1;
        if (next >= options.length) return 0;
        return next;
      });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isOpen && focusedIndex >= 0 && options[focusedIndex]) {
        onChange(options[focusedIndex].value);
        setIsOpen(false);
      } else {
        setIsOpen((prev) => !prev);
      }
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className={cn('custom-select-container', className)}
      id={id}
    >
      <button
        type="button"
        className={cn('custom-select-trigger', isOpen && 'is-open', buttonClassName)}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || selectedOption?.label || placeholder}
      >
        {icon && <span className="custom-select-lead-icon">{icon}</span>}
        <span className="custom-select-label">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={13}
          strokeWidth={2}
          className={cn('custom-select-chevron', isOpen && 'is-rotated')}
        />
      </button>

      {isOpen && (
        <ul
          ref={menuRef}
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            'custom-select-menu',
            align === 'right' ? 'align-right' : 'align-left',
            menuClassName,
          )}
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isFocused = idx === focusedIndex;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                className={cn(
                  'custom-select-option',
                  isSelected && 'is-selected',
                  isFocused && 'is-focused',
                )}
                onClick={() => handleSelect(option.value)}
                onMouseEnter={() => setFocusedIndex(idx)}
              >
                <div className="custom-select-option-content">
                  {option.icon && <span className="option-icon">{option.icon}</span>}
                  <span>{option.label}</span>
                </div>
                {isSelected && (
                  <Check size={13} strokeWidth={2.4} className="custom-select-check" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
