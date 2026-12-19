'use client';

import { Printer } from 'lucide-react';

interface PrintReportButtonProps {
  label?: string;
  ariaLabel?: string;
  className?: string;
}

export function PrintReportButton({
  label = 'Print / Save PDF',
  ariaLabel,
  className,
}: PrintReportButtonProps) {
  return (
    <button
      type="button"
      className={`btn btn-secondary btn-sm print-hide${className ? ` ${className}` : ''}`}
      aria-label={ariaLabel ?? label}
      onClick={() => {
        if (typeof window !== 'undefined') {
          window.print();
        }
      }}
    >
      <Printer size={14} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
