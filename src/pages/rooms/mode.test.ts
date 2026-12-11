import { isRoomsMode, ROOMS_MODE_OPTIONS } from './mode';

describe('rooms mode helpers (KAN-17)', () => {
  test('exposes mutually exclusive vacancy and fill options', () => {
    expect(ROOMS_MODE_OPTIONS.map((option) => option.id)).toEqual(['vacancy', 'fill']);
  });

  test('validates roomsMode values', () => {
    expect(isRoomsMode('vacancy')).toBe(true);
    expect(isRoomsMode('fill')).toBe(true);
    expect(isRoomsMode(null)).toBe(false);
    expect(isRoomsMode('both')).toBe(false);
  });
});
