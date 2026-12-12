/**
 * @fileoverview Labelled form field wrapper that wires id, aria-invalid and aria-describedby
 * onto its control and shows error or helper text.
 */

import React, { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import './FormField.css';

export type FormFieldProps = {
  id: string;
  label?: string;
  labelSize?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  error?: string;
  helper?: string;
  className?: string;
  children?: ReactNode;
};

/**
 * Label, optional subtitle, the control, and error/helper text.
 * @param props - id, label, labelSize, subtitle, error, helper, className and the control as children.
 * @returns The field.
 */
const FormField = ({
  id,
  label,
  labelSize = 'sm',
  subtitle = '',
  error = '',
  helper = '',
  className = '',
  children,
}: FormFieldProps) => {
  const errorId = error ? `${id}-error` : undefined;
  const helperId = helper ? `${id}-helper` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id: (children.props as { id?: string }).id ?? id,
        'aria-invalid': error ? true : (children.props as { 'aria-invalid'?: boolean })['aria-invalid'],
        'aria-describedby': describedBy,
      })
    : children;

  return (
    <div className={`pp-form-field${className ? ` ${className}` : ''}`}>
      {label && (
        <label
          className={`pp-form-field__label pp-form-field__label--${labelSize}`}
          htmlFor={id}
        >
          {label}
        </label>
      )}
      {subtitle && <p className="pp-form-field__subtitle">{subtitle}</p>}
      <div className="pp-form-field__control">{control}</div>
      {error && (
        <p id={errorId} className="pp-form-field__error" role="alert">
          {error}
        </p>
      )}
      {helper && (
        <p id={helperId} className="pp-form-field__helper">
          {helper}
        </p>
      )}
    </div>
  );
};

export default FormField;