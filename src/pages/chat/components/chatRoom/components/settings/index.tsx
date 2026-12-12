/**
 * @fileoverview Chat room overflow menu with an Unmatch action and its confirmation.
 */

import React, { useEffect, useId, useRef, useState } from 'react';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../../../../../api/client';
import type { ChatThread, ChatsResponse } from '../../../../../../types/chat';
import { removeThreadFromData } from '../../../../chatCache';
import './styles.css';

/**
 * Overflow menu for a chat; closes on outside click or Escape.
 * @param props - user: the thread's partner.
 * @returns The menu button, menu and confirm dialog.
 */
export default function Settings({ user }: { user: ChatThread }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;

    /**
     * Closes the menu on a click outside it.
     * @param event - Mouse down.
     */
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    /**
     * Closes the menu on Escape.
     * @param event - Key press.
     */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  /**
   * Unmatches the partner, removes the thread from the cache and returns to the chat list.
   */
  function unmatch() {
    apiFetch('/match/unmatch', {
      method: 'POST',
      body: JSON.stringify({
        to: user.id,
      }),
    }).catch((err) => {
      console.error(err);
    });

    queryClient.setQueriesData<ChatsResponse>({ queryKey: ['chats'] }, (prev) =>
      removeThreadFromData(prev, String(user.id)) ?? undefined
    );
    setConfirmOpen(false);
    navigate('/chat', { replace: true });
  }

  return (
    <div className="ChatSettings" ref={rootRef}>
      <button
        type="button"
        className="ChatSettings__trigger"
        aria-label="Chat settings"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? menuId : undefined}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <MoreVertIcon sx={{ fontSize: 'var(--pp-icon-lg)' }} />
      </button>

      {menuOpen ? (
        <div className="ChatSettings__menu" role="menu" id={menuId}>
          <button
            type="button"
            className="ChatSettings__item"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              navigate(`/viewProfile?id=${user.id}`);
            }}
          >
            View Profile
          </button>
          <button
            type="button"
            className="ChatSettings__item ChatSettings__item--danger"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setConfirmOpen(true);
            }}
          >
            Unmatch
          </button>
        </div>
      ) : null}

      {confirmOpen ? (
        <div
          className="ChatSettings__dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-unmatch-title"
        >
          <div className="ChatSettings__dialogCard">
            <h2 id="chat-unmatch-title">Unmatch with {user.name}?</h2>
            <p>This action cannot be undone.</p>
            <div className="ChatSettings__dialogActions">
              <button
                type="button"
                className="ChatSettings__secondary"
                onClick={() => setConfirmOpen(false)}
              >
                Nevermind
              </button>
              <button
                type="button"
                className="ChatSettings__danger"
                onClick={unmatch}
              >
                Unmatch
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
