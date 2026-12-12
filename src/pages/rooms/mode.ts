/**
 * @fileoverview Rooms modes (list a vacancy or fill one) and their picker copy.
 */

export type RoomsMode = 'vacancy' | 'fill';

export const ROOMS_MODE_OPTIONS: ReadonlyArray<{
  id: RoomsMode;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'vacancy',
    title: 'I have a vacancy',
    subtitle: 'List a room and find roommates to fill it.',
  },
  {
    id: 'fill',
    title: 'I want to fill a vacancy',
    subtitle: 'Browse listings and request to join a home.',
  },
];

/**
 * Type guard for a saved roomsMode value.
 * @param value - Value from the user profile.
 * @returns True for 'vacancy' or 'fill'.
 */
export function isRoomsMode(value: unknown): value is RoomsMode {
  return value === 'vacancy' || value === 'fill';
}
