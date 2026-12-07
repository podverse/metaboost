'use client';

import { LoadingSpinner as OrgLoadingSpinner } from '@podverse/org-react-web';

export type LoadingSpinnerProps = {
  /** Accessible name for the status role. */
  ariaLabel: string;
  /** `sm`, `md`, `lg`, or `xl`. Default `md`. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** `primary` uses the primary border color. Default `default`. */
  variant?: 'default' | 'primary';
  className?: string;
};

export function LoadingSpinner({
  ariaLabel,
  size = 'md',
  variant = 'default',
  className,
}: LoadingSpinnerProps) {
  return (
    <OrgLoadingSpinner ariaLabel={ariaLabel} className={className} size={size} variant={variant} />
  );
}
