import React, { useState } from 'react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Skeleton } from '../../components/skeleton';
import ActiveFeed from './ActiveFeed';
import ModeEntry from './ModeEntry';
import { isRoomsMode, type RoomsMode } from './mode';
import './rooms.css';

async function saveRoomsMode(mode: RoomsMode): Promise<void> {
  const response = await apiFetch('/auth/survey', {
    method: 'POST',
    body: JSON.stringify({ roomsMode: mode }),
  });

  if (!response.ok) {
    let message = 'Could not save your Rooms mode. Try again.';
    try {
      const data = await response.json();
      message = data?.error?.message || data?.message || message;
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
}

function Rooms() {
  const { user, loading, refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [optimisticMode, setOptimisticMode] = useState<RoomsMode | null>(null);

  const roomsMode = optimisticMode ?? (isRoomsMode(user?.roomsMode) ? user.roomsMode : null);

  const handleConfirm = async (mode: RoomsMode) => {
    setSaving(true);
    setError('');
    try {
      await saveRoomsMode(mode);
      setOptimisticMode(mode);
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your Rooms mode.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !roomsMode) {
    return (
      <div className="pp-rooms-page">
        <div
          className="pp-rooms-entry pp-rooms-page__skeleton"
          role="status"
          aria-live="polite"
          aria-busy="true"
          aria-label="Loading Rooms"
        >
          <Skeleton className="pp-rooms-page__skeleton-title" />
          <Skeleton className="pp-rooms-page__skeleton-subtitle" />
          <div className="pp-rooms-entry__choices" aria-hidden="true">
            {[0, 1].map((index) => (
              <div key={index} className="pp-rooms-page__skeleton-choice">
                <Skeleton className="pp-rooms-page__skeleton-choice-title" />
                <Skeleton className="pp-rooms-page__skeleton-choice-body" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pp-rooms-page">
      {roomsMode ? (
        <ActiveFeed mode={roomsMode} />
      ) : (
        <ModeEntry saving={saving} error={error} onConfirm={handleConfirm} />
      )}
    </div>
  );
}

export default Rooms;
