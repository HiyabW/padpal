/**
 * @fileoverview Toggle pill for single- and multi-select options.
 */

import React, { type ButtonHTMLAttributes, type ReactNode } from 'react';
import './SelectionPill.css';

export type SelectionPillProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  children?: ReactNode;
  selected?: boolean;
  type?: 'button' | 'submit' | 'reset';
};

/**
 * Single-select / multi-select option pill for onboarding.
 * Selected = light surface; unselected = dark input fill (KAN-11 mockups).
 * @param props - selected flag and any native button props.
 * @returns The pill button.
 */
const SelectionPill = ({
  children,
  selected = false,
  type = 'button',
  className = '',
  disabled = false,
  ...rest
}: SelectionPillProps) => {
  const classNames = [
    'pp-selection-pill',
    selected && 'pp-selection-pill--selected',
    disabled && 'pp-selection-pill--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classNames}
      aria-pressed={selected}
      disabled={disabled}
      {...rest}
    >
      {children}
    </button>
  );
};

export default SelectionPill;
