/**
 * @fileoverview One hub integration on the user card (Steam games, a Spotify or Apple Music
 * playlist, Letterboxd films, Goodreads books, a YouTube video, or a Strava link). Every tile
 * opens the app or site.
 */

import { useState } from 'react';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import IntegrationIcon from './IntegrationIcon';
import type { IntegrationItemView, IntegrationView } from './integrationView';
import './styles.css';

type IntegrationSectionProps = {
  view: IntegrationView;
  /** First name for the Strava link copy. */
  firstName?: string;
};

type TileProps = {
  item: IntegrationItemView;
  className: string;
  label: string;
  children: React.ReactNode;
};

/**
 * Stops card swipe and tap handlers from seeing a link tap.
 * @param event - Click event.
 */
function stopCardGesture(event: React.SyntheticEvent) {
  event.stopPropagation();
}

/**
 * External link tile.
 * @param props - Item, class, accessible label and content.
 * @returns The link.
 */
function Tile({ item, className, label, children }: TileProps) {
  return (
    <a
      className={className}
      href={item.link}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      onClick={stopCardGesture}
    >
      {children}
    </a>
  );
}

/**
 * Card section for a connected hub app.
 * @param props - Section view and the owner's first name.
 * @returns The section.
 */
function IntegrationSection({ view, firstName }: IntegrationSectionProps) {
  const [broken, setBroken] = useState<Record<string, true>>({});

  /**
   * Image with a text fallback when it fails to load.
   * @param src - Image URL.
   * @param fallback - Text shown instead.
   * @returns The image or fallback.
   */
  const image = (src: string, fallback: string) =>
    src && !broken[src] ? (
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        onError={() => setBroken((current) => ({ ...current, [src]: true }))}
      />
    ) : (
      <span className="pp-integration__fallback">{fallback}</span>
    );

  const head = (
    <h3 className="pp-integration__head">
      <a
        className="pp-integration__title-link"
        href={view.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`${view.title} on ${view.name}`}
        onClick={stopCardGesture}
      >
        <IntegrationIcon provider={view.provider} className="pp-integration__mark" />
        <span className="pp-integration__title">{view.title}</span>
      </a>
    </h3>
  );

  if (view.layout === 'link') {
    return (
      <section className="pp-integration" aria-label={view.name}>
        <a
          className="pp-integration__link-row"
          href={view.url}
          target="_blank"
          rel="noreferrer"
          onClick={stopCardGesture}
        >
          <span className={`pp-integration__badge pp-integration__badge--${view.provider}`}>
            <IntegrationIcon provider={view.provider} color="#fff" />
          </span>
          <span className="pp-integration__link-copy">
            <span className="pp-integration__link-title">
              {firstName ? `See ${firstName}’s activities` : 'See activities'}
            </span>
            <span className="pp-integration__link-sub">On {view.name}</span>
          </span>
          <ChevronRightRoundedIcon className="pp-integration__chevron" />
        </a>
      </section>
    );
  }

  if (view.layout === 'tracks') {
    return (
      <section className="pp-integration" aria-label={view.name}>
        <a
          className="pp-integration__album"
          href={view.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`${view.title} on ${view.name}`}
          onClick={stopCardGesture}
        >
          <span className="pp-integration__album-art">{image(view.imageUrl, '♪')}</span>
          <span className="pp-integration__album-copy">
            <span className="pp-integration__album-kicker">
              <IntegrationIcon provider={view.provider} className="pp-integration__mark" />
              {view.name}
            </span>
            <span className="pp-integration__album-title">{view.title}</span>
            {view.subtitle ? (
              <span className="pp-integration__album-sub">{view.subtitle}</span>
            ) : null}
          </span>
        </a>
        {view.items.length ? (
          <ol className="pp-integration__tracks">
            {view.items.slice(0, 5).map((item, index) => (
              <li key={item.id}>
                <Tile
                  item={item}
                  className="pp-integration__track"
                  label={[item.title, item.subtitle].filter(Boolean).join(' by ')}
                >
                  <span className="pp-integration__track-num">{index + 1}</span>
                  <span className="pp-integration__track-copy">
                    <span className="pp-integration__track-title">{item.title}</span>
                    {item.subtitle ? (
                      <span className="pp-integration__track-sub">{item.subtitle}</span>
                    ) : null}
                  </span>
                </Tile>
              </li>
            ))}
          </ol>
        ) : null}
      </section>
    );
  }

  if (view.layout === 'video') {
    const item = view.items[0] || {
      id: view.url,
      title: view.title,
      subtitle: view.subtitle,
      imageUrl: view.imageUrl,
      link: view.url,
    };
    return (
      <section className="pp-integration" aria-label={view.name}>
        {head}
        <Tile item={item} className="pp-integration__video" label={item.title || 'Watch on YouTube'}>
          <span className="pp-integration__video-frame">
            {image(item.imageUrl, 'Watch')}
            <span className="pp-integration__play" aria-hidden>
              <PlayArrowRoundedIcon />
            </span>
          </span>
          {item.title ? <span className="pp-integration__video-title">{item.title}</span> : null}
          {item.subtitle ? (
            <span className="pp-integration__video-sub">{item.subtitle}</span>
          ) : null}
        </Tile>
      </section>
    );
  }

  if (view.layout === 'games') {
    return (
      <section className="pp-integration" aria-label={view.name}>
        {head}
        <div className="pp-integration__games">
          {view.items.slice(0, 4).map((item) => (
            <Tile key={item.id} item={item} className="pp-integration__game" label={item.title}>
              <span className="pp-integration__game-art">{image(item.imageUrl, item.title)}</span>
              <span className="pp-integration__game-title">{item.title}</span>
              {item.subtitle ? (
                <span className="pp-integration__game-sub">{item.subtitle}</span>
              ) : null}
            </Tile>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="pp-integration" aria-label={view.name}>
      {head}
      <div className="pp-integration__posters">
        {view.items.map((item) => (
          <Tile key={item.id} item={item} className="pp-integration__poster" label={item.title}>
            <span className="pp-integration__poster-art">{image(item.imageUrl, item.title)}</span>
            <span className="pp-integration__poster-title">{item.title}</span>
            {item.subtitle ? (
              <span className="pp-integration__poster-sub">{item.subtitle}</span>
            ) : null}
          </Tile>
        ))}
      </div>
    </section>
  );
}

export default IntegrationSection;
