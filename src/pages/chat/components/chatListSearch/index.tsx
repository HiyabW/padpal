/**
 * @fileoverview Search field for the Matches list.
 */

import React from 'react';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import './styles.css';

export type ChatListSearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
};

/**
 * Instagram / iOS Messages-style pill search for the Matches list, with a clear button.
 * @param props - value, onChange, placeholder and accessible label.
 * @returns The search field.
 */
function ChatListSearch({
  value,
  onChange,
  placeholder = 'Search',
  label = 'Search matches',
}: ChatListSearchProps) {
  return (
    <label className="ChatListSearch">
      <SearchRoundedIcon
        className="ChatListSearch__icon"
        sx={{ fontSize: 'var(--pp-icon-sm)' }}
        aria-hidden
      />
      <input
        type="search"
        className="ChatListSearch__input"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        enterKeyHint="search"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label={label}
      />
      {value ? (
        <button
          type="button"
          className="ChatListSearch__clear"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <CloseRoundedIcon sx={{ fontSize: 'var(--pp-icon-sm)' }} />
        </button>
      ) : null}
    </label>
  );
}

export default ChatListSearch;
