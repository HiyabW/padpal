/**
 * @fileoverview Small building blocks for the profile settings sheet: menu rows, the
 * full-width save button and photo thumbnails.
 */

import React, { useState } from 'react';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { Skeleton } from '../../../components/skeleton';
import { PrimaryButton } from '../../../components/ui';

/**
 * Full-width primary button used to save a settings editor.
 * @param props - Label, button type, busy and disabled flags, and onClick.
 * @returns The button.
 */
export function SettingsPrimaryButton({
  children,
  type = 'submit',
  busy = false,
  disabled = false,
  onClick,
}: {
  children: React.ReactNode;
  type?: 'submit' | 'button';
  busy?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <PrimaryButton
      type={type}
      variant="primary"
      fullWidth
      loading={busy}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </PrimaryButton>
  );
}

/**
 * Photo thumbnail that shows a shimmer until the image loads.
 * @param props - src and alt.
 * @returns The thumbnail.
 */
export function PhotoThumb({ src, alt }: { src: string; alt: string }) {
  const [ready, setReady] = useState(false);

  return (
    <span className="pp-profile-settings__photo-thumb">
      {ready ? null : (
        <Skeleton className="pp-profile-settings__photo-thumb-pending" />
      )}
      <img
        src={src}
        alt={alt}
        className={
          ready
            ? 'pp-profile-settings__photo-thumb-img'
            : 'pp-profile-settings__photo-thumb-img pp-profile-settings__photo-thumb-img--pending'
        }
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
      />
    </span>
  );
}

type RowProps = {
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  alert?: boolean;
  onClick: () => void;
  showChevron?: boolean;
  danger?: boolean;
  signOut?: boolean;
  disabled?: boolean;
};

/**
 * Settings menu row with icon, label, sublabel, alert badge and chevron.
 * @param props - Label, sublabel, icon, alert/danger/sign-out/disabled flags and onClick.
 * @returns The row button.
 */
export function SettingsRow({
  label,
  sublabel,
  icon,
  alert,
  onClick,
  showChevron = true,
  danger = false,
  signOut = false,
  disabled = false,
}: RowProps) {
  return (
    <button
      type="button"
      className={`pp-profile-settings__row${
        danger ? ' pp-profile-settings__row--danger' : ''
      }${signOut ? ' pp-profile-settings__row--signout' : ''}${
        disabled ? ' pp-profile-settings__row--disabled' : ''
      }`}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
    >
      <span className="pp-profile-settings__row-leading">
        {icon ? (
          <span className="pp-profile-settings__row-icon">{icon}</span>
        ) : null}
        <span className="pp-profile-settings__row-copy">
          <span className="pp-profile-settings__row-label">
            {alert ? (
              <ErrorOutlineRoundedIcon
                className="pp-profile-settings__alert"
                fontSize="small"
                aria-label="Action needed"
              />
            ) : null}
            {label}
          </span>
          {sublabel ? (
            <span className="pp-profile-settings__row-sublabel">{sublabel}</span>
          ) : null}
        </span>
      </span>
      {showChevron ? (
        <ChevronRightRoundedIcon
          className="pp-profile-settings__chevron"
          fontSize="small"
          aria-hidden
        />
      ) : null}
    </button>
  );
}
