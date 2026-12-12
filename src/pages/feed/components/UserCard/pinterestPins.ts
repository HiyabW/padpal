/**
 * @fileoverview Validates a user's saved Pinterest board before the card renders it.
 */

import type { FeedUser } from '../../../../types/feed';

const BOARD_HOSTS = ['www.pinterest.com', 'pinterest.com'];
const PIN_IMAGE_HOSTS = ['i.pinimg.com'];
const MAX_PINS = 10;

export type PinterestPinView = {
  id: string;
  imageUrl: string;
  link: string;
  description: string;
};

export type PinterestBoardView = {
  url: string;
  name: string;
  pins: PinterestPinView[];
};

/**
 * Parses an https URL on one of the allowed hosts.
 * @param raw - URL string.
 * @param hosts - Allowed hostnames.
 * @returns The URL, or null when invalid or off-host.
 */
function httpsUrl(raw: string, hosts: string[]): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    if (!hosts.includes(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

/**
 * Pins safe to render. Drops anything that isn't a Pinterest image and pin page.
 * @param user - Candidate.
 * @returns The board with up to MAX_PINS safe pins, or null when no pin is safe.
 */
export function pinterestBoardView(
  user: FeedUser | null | undefined
): PinterestBoardView | null {
  const board = user?.pinterestBoard;
  if (!board || typeof board !== 'object') return null;

  const pins = Array.isArray(board.pins) ? board.pins : [];
  const safePins: PinterestPinView[] = [];
  for (const pin of pins) {
    if (safePins.length >= MAX_PINS) break;
    if (!pin) continue;
    const image = httpsUrl(String(pin.imageUrl || ''), PIN_IMAGE_HOSTS);
    const link = httpsUrl(String(pin.link || ''), BOARD_HOSTS);
    if (!image || !link) continue;
    const id = String(pin.id || '').trim();
    safePins.push({
      id: id || link.toString(),
      imageUrl: image.toString(),
      link: link.toString(),
      description: typeof pin.description === 'string' ? pin.description.trim() : '',
    });
  }

  if (!safePins.length) return null;

  const boardUrl = httpsUrl(String(board.url || ''), BOARD_HOSTS);
  const name = typeof board.name === 'string' ? board.name.trim() : '';
  return {
    url: boardUrl ? boardUrl.toString() : '',
    name,
    pins: safePins,
  };
}
