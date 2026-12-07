import { Button as OrgButton } from '@podverse/org-react-web';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'link' | 'danger';

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  variant?: ButtonVariant;
  loading?: boolean;
  children?: ReactNode;
};

export function Button({
  variant = 'secondary',
  type = 'button',
  disabled = false,
  loading = false,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <OrgButton
      {...props}
      className={className}
      disabled={disabled}
      loading={loading}
      type={type}
      variant={variant}
    >
      {children}
    </OrgButton>
  );
}
