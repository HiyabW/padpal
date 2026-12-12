/**
 * @fileoverview Design-system button with primary, secondary and ghost variants and a loading spinner.
 */

import React, { type ButtonHTMLAttributes, type ReactNode } from 'react';
import './PrimaryButton.css';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export type PrimaryButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  children?: ReactNode;
  variant?: ButtonVariant;
  type?: 'button' | 'submit' | 'reset';
  fullWidth?: boolean;
  loading?: boolean;
};

/**
 * Button that disables itself and shows a spinner while loading.
 * @param props - variant, fullWidth, loading and any native button props.
 * @returns The button.
 */
const PrimaryButton = ({
  children,
  variant = 'primary',
  type = 'button',
  fullWidth = false,
  loading = false,
  disabled = false,
  onClick,
  className = '',
  ...rest
}: PrimaryButtonProps) => {
  const isDisabled = disabled || loading;

  const classNames = [
    'pp-btn',
    `pp-btn--${variant}`,
    fullWidth && 'pp-btn--full-width',
    loading && 'pp-btn--loading',
    isDisabled && 'pp-btn--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classNames}
      disabled={isDisabled}
      onClick={onClick}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className="pp-btn__spinner" aria-hidden="true" />}
      <span className="pp-btn__label">{children}</span>
    </button>
  );
};

export default PrimaryButton;