import type { FeedUser } from '../../../../types/feed';

const BOARD_HOSTS = ['www.pinterest.com', 'pinterest.com'];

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

/** Pins safe to render. Drops anything that isn't a Pinterest image and pin page. */
export function pinterestBoardView(
  user: FeedUser | null | undefined
): PinterestBoardView | null {
  const board = user?.pinterestBoard;
  if (!board || typeof board !== 'object') return null;

  const pins = Array.isArray(board.pins) ? board.pins : [];
  const safePins: PinterestPinView[] = [];
  for (const pin of pins) {
    if (safePins.length >= 10) break;
    if (!pin) continue;
    const image = httpsUrl(String(pin.imageUrl || ''), ['i.pinimg.com']);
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
