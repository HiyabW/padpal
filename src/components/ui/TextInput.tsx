/**
 * @fileoverview Design-system text input with error styling and optional start/end adornments.
 */

import React, { type ChangeEventHandler, type InputHTMLAttributes, type ReactNode } from 'react';
import './TextInput.css';

export type TextInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange'
> & {
  id?: string;
  type?: string;
  value?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
  className?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
};

/**
 * Text input; wraps itself in an adornment container only when an adornment is given.
 * @param props - value/onChange, error, fullWidth, startAdornment, endAdornment and native input props.
 * @returns The input, or the wrapper holding it.
 */
const TextInput = ({
  id,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  error = false,
  disabled = false,
  fullWidth = true,
  startAdornment = null,
  endAdornment = null,
  className = '',
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...rest
}: TextInputProps) => {
  const hasStart = Boolean(startAdornment);
  const hasEnd = Boolean(endAdornment);
  const inputClassNames = [
    'pp-input',
    error && 'pp-input--error',
    fullWidth && 'pp-input--full-width',
    hasStart && 'pp-input--with-start-adornment',
    hasEnd && 'pp-input--with-adornment',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const input = (
    <input
      id={id}
      type={type}
      className={inputClassNames}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      aria-invalid={ariaInvalid ?? (error ? true : undefined)}
      aria-describedby={ariaDescribedBy}
      {...rest}
    />
  );

  if (!hasStart && !hasEnd) {
    return input;
  }

  return (
    <div className={`pp-input-wrapper${fullWidth ? ' pp-input-wrapper--full-width' : ''}`}>
      {hasStart ? (
        <div className="pp-input-wrapper__adornment pp-input-wrapper__adornment--start">
          {startAdornment}
        </div>
      ) : null}
      {input}
      {hasEnd ? (
        <div className="pp-input-wrapper__adornment">{endAdornment}</div>
      ) : null}
    </div>
  );
};

export default TextInput;
