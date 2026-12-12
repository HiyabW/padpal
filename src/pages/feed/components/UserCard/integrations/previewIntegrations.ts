/**
 * @fileoverview Fixture hub integrations for `?preview=1` visual QA. `&hub=steam,spotify` picks
 * which ones a preview card shows.
 */

import type { ProfileIntegration } from '../../../../../types/feed';

const STEAM_IMG = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps';
const LB_IMG = 'https://a.ltrbxd.com/resized/film-poster';
const GR_IMG = 'https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books';

export const PREVIEW_INTEGRATIONS: ProfileIntegration[] = [
  {
    provider: 'steam',
    url: 'https://steamcommunity.com/id/preview',
    title: 'Most played on Steam',
    items: [
      {
        id: '1086940',
        title: "Baldur's Gate 3",
        subtitle: '35 hrs',
        imageUrl: `${STEAM_IMG}/1086940/3dd81008e9c385caf68152450c22353f6a8abec9/capsule_184x69.jpg`,
        link: 'https://store.steampowered.com/app/1086940/',
      },
      {
        id: '2124490',
        title: 'SILENT HILL 2',
        subtitle: '30 hrs',
        imageUrl: `${STEAM_IMG}/2124490/capsule_184x69.jpg`,
        link: 'https://store.steampowered.com/app/2124490/',
      },
      {
        id: '870780',
        title: 'Control Ultimate Edition',
        subtitle: '8.7 hrs',
        imageUrl: `${STEAM_IMG}/870780/40054b94c2e8734ad9e76787534af5ba1b034a53/capsule_184x69.jpg`,
        link: 'https://store.steampowered.com/app/870780/',
      },
      {
        id: '1799840',
        title: "Queen's Domain",
        subtitle: '2 hrs',
        imageUrl: `${STEAM_IMG}/1799840/a6f01f7863ee0be19fa710061f41799b84c1f371/capsule_184x69.jpg`,
        link: 'https://store.steampowered.com/app/1799840/',
      },
    ],
  },
  {
    provider: 'spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
    title: 'Today’s Top Hits',
    subtitle: 'Playlist',
    imageUrl: 'https://i.scdn.co/image/ab67706f0000000221a4937872f1dc81e2f37cd1',
    items: [
      { id: 't1', title: 'VOGUE (feat. Tame Impala & FKA Twigs)', subtitle: 'Don Toliver, Tame Impala, FKA twigs', link: 'https://open.spotify.com/track/0KZi2EIPlUGzm75Mcp9MGo' },
      { id: 't2', title: 'BbY WOW', subtitle: 'KAROL G, Judeline, rusowsky', link: 'https://open.spotify.com/track/3h5T5JypYU7huFiVYhv1dr' },
      { id: 't3', title: 'Housewife', subtitle: 'Tate McRae', link: 'https://open.spotify.com/track/2sFepQNyl1WjpROruP8bJ0' },
      { id: 't4', title: 'Nicole Kidman', subtitle: 'ADÉLA', link: 'https://open.spotify.com/track/70cHKK8bHAfJrOGVnfRG9J' },
    ],
  },
  {
    provider: 'letterboxd',
    url: 'https://letterboxd.com/preview/',
    title: 'Recently watched',
    items: [
      { id: 'f1', title: 'Dune: Part Three', subtitle: '★★½', imageUrl: `${LB_IMG}/1/0/5/7/4/6/1/1057461-dune-part-three-0-600-0-900-crop.jpg`, link: 'https://letterboxd.com/film/dune-part-three/' },
      { id: 'f2', title: 'All of a Sudden', subtitle: '★★★★', imageUrl: `${LB_IMG}/1/3/5/3/4/0/3/1353403-all-of-a-sudden-2026-0-600-0-900-crop.jpg`, link: 'https://letterboxd.com/film/all-of-a-sudden-2026/' },
      { id: 'f3', title: 'The Holy Boy', subtitle: '★★★½', imageUrl: `${LB_IMG}/9/8/5/3/4/5/985345-the-holy-boy-0-600-0-900-crop.jpg`, link: 'https://letterboxd.com/film/the-holy-boy/' },
      { id: 'f4', title: 'The Further Mis-Adventures of Cliff Booth', subtitle: '★★★', imageUrl: `${LB_IMG}/1/3/3/4/3/3/9/1334339-the-further-mis-adventures-of-cliff-booth-0-600-0-900-crop.jpg`, link: 'https://letterboxd.com/film/the-further-mis-adventures-of-cliff-booth/' },
      { id: 'f5', title: 'The Spiral', subtitle: '★★', imageUrl: `${LB_IMG}/1/2/9/4/1/4/2/1294142-the-spiral-2026-0-600-0-900-crop.jpg`, link: 'https://letterboxd.com/film/the-spiral-2026/' },
    ],
  },
  {
    provider: 'goodreads',
    url: 'https://www.goodreads.com/user/show/4085451',
    title: 'Favorite books',
    items: [
      { id: 'b1', title: 'The Count of Monte Cristo', subtitle: 'Alexandre Dumas', imageUrl: `${GR_IMG}/1724863997l/7126.jpg`, link: 'https://www.goodreads.com/book/show/7126' },
      { id: 'b2', title: 'Neuromancer', subtitle: 'William Gibson', imageUrl: `${GR_IMG}/1167348726l/22328.jpg`, link: 'https://www.goodreads.com/book/show/22328' },
      { id: 'b3', title: 'The Princess Bride', subtitle: 'William Goldman', imageUrl: `${GR_IMG}/1327903636l/21787.jpg`, link: 'https://www.goodreads.com/book/show/21787' },
      { id: 'b4', title: 'Me Talk Pretty One Day', subtitle: 'David Sedaris', imageUrl: `${GR_IMG}/1431013639l/4137.jpg`, link: 'https://www.goodreads.com/book/show/4137' },
      { id: 'b5', title: 'Freakonomics', subtitle: 'Steven D. Levitt', imageUrl: `${GR_IMG}/1550917827l/1202.jpg`, link: 'https://www.goodreads.com/book/show/1202' },
    ],
  },
  {
    provider: 'youtube',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    title: 'On YouTube',
    items: [
      {
        id: 'jfKfPfyJRdk',
        title: 'lofi hip hop radio 📚 beats to relax/study to',
        subtitle: 'Lofi Girl',
        imageUrl: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg',
        link: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
      },
    ],
  },
  {
    provider: 'strava',
    url: 'https://www.strava.com/athletes/227615',
    title: 'On Strava',
  },
];

/**
 * Fixture integrations for a preview card.
 * @param hub - Comma-separated provider ids from `?hub=`, or null for the default pair.
 * @returns The chosen fixtures.
 */
export function previewIntegrations(hub: string | null): ProfileIntegration[] {
  const wanted = (hub || 'steam,spotify').split(',').map((id) => id.trim());
  return PREVIEW_INTEGRATIONS.filter((entry) => wanted.includes(entry.provider));
}
