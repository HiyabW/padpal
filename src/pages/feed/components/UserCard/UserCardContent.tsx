import React, { useMemo, useState } from 'react';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';
import { isNativePlatform } from '../../../../native/capacitor';
import { shareOrigin } from '../../../../native/deepLinks';
import { normalizeFeedImages } from '../../../../utils/feedImages';
import type { FeedImageEntry, FeedUser } from '../../../../types/feed';
import SocialIcon, { type SocialKind } from './SocialIcon';
import PinterestIcon from './PinterestIcon';
import { pinterestBoardView } from './pinterestPins';
import {
  formatMoveInCardLabel,
  readStringList,
} from '../feedPreferenceHelpers';
import {
  ageFromBirthday,
  hobbyChipLabel,
  isAccountNewHere,
  lifestyleTagsFromUser,
  showVerifiedBadge,
  normalizePrompts,
  sharedHobbyTags,
  splitLeadingIcon,
} from './tagLabels';
import './styles.css';

function IconText({
  label,
  iconClassName,
}: {
  label: string;
  iconClassName: string;
}) {
  const { icon, text } = splitLeadingIcon(label);
  if (!icon) return <>{text}</>;
  // Color emoji (Emoji_Presentation) vs text symbols (♀ ♂ ⚧) — symbols sit low.
  const isColorEmoji = /\p{Emoji_Presentation}/u.test(icon);
  const iconClass = isColorEmoji
    ? iconClassName
    : `${iconClassName} ${iconClassName}--symbol`;
  return (
    <>
      <span className={iconClass} aria-hidden>
        {icon}
      </span>
      <span>{text}</span>
    </>
  );
}

export type UserCardContentProps = {
  user: FeedUser;
  images: FeedImageEntry[];
  feedOrViewProfile?: string;
  isActive?: boolean;
  /** Current viewer hobbies — used for “You guys both like…” chips. */
  viewerHobbies?: string[];
};

type SocialLink = {
  key: SocialKind;
  href: string;
  label: string;
};

function toSocialHref(raw: string, kind: SocialKind): string {
  const value = raw.trim();
  if (/^https?:\/\//i.test(value)) return value;
  const handle = value.replace(/^@/, '');
  if (kind === 'ig') return `https://instagram.com/${handle}`;
  if (kind === 'x') return `https://x.com/${handle}`;
  return `https://www.tiktok.com/@${handle}`;
}

function readConnectionHandle(user: FeedUser): string {
  const handle = user.socialConnections?.instagram?.handle;
  return typeof handle === 'string' ? handle.trim().replace(/^@/, '') : '';
}

function socialLinksFromUser(user: FeedUser): SocialLink[] {
  const links: SocialLink[] = [];
  const ig =
    user.socialConnections?.instagram?.profileUrl ||
    user.instagram ||
    user.instagramUrl;
  const x =
    user.socialConnections?.twitter?.profileUrl ||
    user.twitter ||
    user.x ||
    user.twitterUrl;
  const tiktok =
    user.socialConnections?.tiktok?.profileUrl ||
    user.tiktok ||
    user.tiktokUrl;
  if (typeof ig === 'string' && ig.trim()) {
    links.push({
      key: 'ig',
      href: toSocialHref(ig, 'ig'),
      label: 'Instagram',
    });
  }
  if (typeof x === 'string' && x.trim()) {
    links.push({ key: 'x', href: toSocialHref(x, 'x'), label: 'X' });
  }
  if (typeof tiktok === 'string' && tiktok.trim()) {
    links.push({
      key: 'tiktok',
      href: toSocialHref(tiktok, 'tiktok'),
      label: 'TikTok',
    });
  }
  return links;
}

function readBudgetMax(user: FeedUser): number | null {
  const max = user.budget?.[0]?.max;
  if (typeof max === 'number' && Number.isFinite(max)) return max;
  return null;
}

/** Picked neighborhood (e.g. Santa Monica), else first move-to city. */
function readMoveToCity(user: FeedUser): string | null {
  if (typeof user.neighborhood === 'string' && user.neighborhood.trim()) {
    return user.neighborhood.trim();
  }
  const cities = readStringList(user.city);
  return cities[0] ?? null;
}

/**
 * Home-feed / profile card body matching the KAN-64 mockups:
 * hero overlays → About Me → photos interleaved with prompts.
 */
function UserCardContent({
  user,
  images,
  feedOrViewProfile = 'feed',
  viewerHobbies = [],
}: UserCardContentProps) {
  const [brokenSrcs, setBrokenSrcs] = useState<Record<string, true>>({});

  const safeImages = useMemo(() => {
    const normalized = normalizeFeedImages(images, user.email);
    return normalized.filter((entry) => {
      const src = entry.image;
      return Boolean(src) && !brokenSrcs[String(src)];
    });
  }, [images, user.email, brokenSrcs]);

  const hero = safeImages[0];
  const rest = safeImages.slice(1);
  const age = ageFromBirthday(user.age);
  const tags = useMemo(() => lifestyleTagsFromUser(user), [user]);
  const prompts = useMemo(() => normalizePrompts(user.prompts), [user.prompts]);
  // Shared interests are a feed-only cue (“you + this candidate”), never own/other profile.
  const onFeed = feedOrViewProfile === 'feed';
  const commonHobbies = useMemo(
    () => (onFeed ? sharedHobbyTags(user.hobbies, viewerHobbies) : []),
    [onFeed, user.hobbies, viewerHobbies]
  );
  const socials = useMemo(() => socialLinksFromUser(user), [user]);
  const igSnapshot = useMemo(() => {
    const items = user.socialConnections?.instagram?.feedSnapshot;
    if (!Array.isArray(items)) return [];
    return items.filter((item) => item && typeof item.permalink === 'string' && item.permalink);
  }, [user.socialConnections?.instagram?.feedSnapshot]);
  const igHandle = readConnectionHandle(user);
  const pinterest = useMemo(() => pinterestBoardView(user), [user]);
  const budgetMax = readBudgetMax(user);
  const moveInLabel = formatMoveInCardLabel(user.expectedMoveOut);
  const moveToCity = readMoveToCity(user);
  const showNewHere = isAccountNewHere(user);
  const hasCommon = onFeed && commonHobbies.length > 0;

  const markBroken = (src: string | undefined) => {
    if (!src) return;
    setBrokenSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const displayName = user.name ?? 'PadPal';
  const ageSuffix = age != null ? `, ${age}` : '';
  const nameLine = `${displayName}${ageSuffix}`;
  const verified = showVerifiedBadge(user);

  const handleShare = async () => {
    const shareUrl = `${shareOrigin(isNativePlatform)}/viewProfile?id=${encodeURIComponent(
      String(user._id ?? user.email)
    )}`;
    const payload = {
      title: `${user.name ?? 'PadPal'} on PadPal`,
      text: user.bio ? String(user.bio).slice(0, 120) : 'Check out this PadPal',
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
    } catch {
      /* user cancelled or share failed — fall through */
    }
    if (shareUrl && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {
        /* ignore */
      }
    }
  };

  const interleaved = useMemo(() => {
    const blocks: Array<
      | { type: 'photo'; entry: FeedImageEntry; key: string }
      | { type: 'prompt'; prompt: (typeof prompts)[number]; key: string }
    > = [];
    const promptQueue = [...prompts];
    rest.forEach((entry, index) => {
      if (index > 0) {
        const nextPrompt = promptQueue.shift();
        if (nextPrompt) {
          blocks.push({
            type: 'prompt',
            prompt: nextPrompt,
            key: `prompt-${index}-${nextPrompt.prompt}`,
          });
        }
      }
      blocks.push({
        type: 'photo',
        entry,
        key: `photo-${entry.image}-${index}`,
      });
    });
    // First prompt sits between photo 2 and 3 in the mockup; if only one extra
    // photo, still show prompts after the first follow-up image.
    if (rest.length === 1) {
      const nextPrompt = promptQueue.shift();
      if (nextPrompt) {
        blocks.push({
          type: 'prompt',
          prompt: nextPrompt,
          key: `prompt-after-1-${nextPrompt.prompt}`,
        });
      }
    }
    promptQueue.forEach((prompt, index) => {
      blocks.push({
        type: 'prompt',
        prompt,
        key: `prompt-tail-${index}-${prompt.prompt}`,
      });
    });
    return blocks;
  }, [rest, prompts]);

  return (
    <div className="pp-user-card">
      <div className="pp-user-card__hero">
        <div className="pp-user-card__hero-media">
          {hero?.image ? (
            <img
              className="pp-user-card__hero-img"
              src={hero.image}
              alt=""
              draggable={false}
              onError={() => markBroken(hero.image)}
            />
          ) : (
            <div className="pp-user-card__hero-fallback" aria-hidden="true" />
          )}
          <div className="pp-user-card__hero-fade" aria-hidden="true" />

          <div className="pp-user-card__actions">
            <button
              type="button"
              className="pp-user-card__share"
              aria-label={`Share ${user.name ?? 'profile'}`}
              onClick={handleShare}
            >
              <IosShareRoundedIcon className="pp-user-card__share-icon" />
            </button>
            {socials.map((s) => (
              <a
                key={s.key}
                className="pp-user-card__social"
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                onClick={(e) => e.stopPropagation()}
              >
                <SocialIcon kind={s.key} />
              </a>
            ))}
          </div>

          <div className="pp-user-card__hero-footer">
            {showNewHere ? (
              <div className="pp-user-card__badges">
                <span className="pp-user-card__badge">New here</span>
              </div>
            ) : null}

            <div className="pp-user-card__hero-meta">
              <div className="pp-user-card__identity">
                <h2
                  className="pp-user-card__name"
                  aria-label={nameLine}
                  style={{ '--pp-name-chars': nameLine.length } as React.CSSProperties}
                >
                  <span className="pp-user-card__name-text">{displayName}</span>
                  {ageSuffix ? (
                    <span className="pp-user-card__name-age">{ageSuffix}</span>
                  ) : null}
                  {verified ? (
                    <VerifiedRoundedIcon
                      className="pp-user-card__name-icon"
                      sx={{ fontSize: 'var(--pp-icon-sm)' }}
                      titleAccess="Verified"
                    />
                  ) : null}
                </h2>
                {budgetMax != null || moveInLabel ? (
                  <p className="pp-user-card__stats">
                    {budgetMax != null ? (
                      <span
                        className="pp-user-card__budget"
                        aria-label={`Budget ${budgetMax}`}
                      >
                        <span className="pp-user-card__budget-icon" aria-hidden>
                          💸
                        </span>
                        <span>{budgetMax}</span>
                      </span>
                    ) : null}
                    {moveInLabel ? (
                      <span
                        className="pp-user-card__move-in"
                        aria-label={`Move-in ${moveInLabel}`}
                      >
                        <span className="pp-user-card__budget-icon" aria-hidden>
                          🗓️
                        </span>
                        <span>{moveInLabel}</span>
                      </span>
                    ) : null}
                  </p>
                ) : null}
                {moveToCity ? (
                  <p className="pp-user-card__stats pp-user-card__stats--city">
                    <span
                      className="pp-user-card__city"
                      aria-label={`Looking in ${moveToCity}`}
                    >
                      <span className="pp-user-card__budget-icon" aria-hidden>
                        📍
                      </span>
                      <span>{moveToCity}</span>
                    </span>
                  </p>
                ) : null}
              </div>
            </div>

            {hasCommon ? (
              <div className="pp-user-card__common">
                <span className="pp-user-card__common-label">
                  You guys both like:
                </span>
                <div className="pp-user-card__common-tags">
                  {commonHobbies.map((hobby) => (
                    <span key={hobby} className="pp-user-card__common-tag">
                      <IconText
                        label={hobbyChipLabel(hobby)}
                        iconClassName="pp-user-card__common-tag-icon"
                      />
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <section className="pp-user-card__section">
        <div className="pp-user-card__section-head">
          <h3 className="pp-user-card__section-title">About Me</h3>
        </div>
        {user.bio ? <p className="pp-user-card__bio">{user.bio}</p> : null}
        {tags.length > 0 ? (
          <div className="pp-user-card__tags">
            {tags.map((tag) => (
              <span key={tag.key} className="pp-user-card__tag">
                <IconText
                  label={tag.label}
                  iconClassName="pp-user-card__tag-icon"
                />
              </span>
            ))}
          </div>
        ) : null}
      </section>

      {interleaved.map((block) => {
        if (block.type === 'prompt') {
          return (
            <section key={block.key} className="pp-user-card__prompt">
              <h3 className="pp-user-card__prompt-title">
                {block.prompt.emoji ? (
                  <span className="pp-user-card__prompt-emoji" aria-hidden>
                    {block.prompt.emoji}
                  </span>
                ) : null}
                <span>{block.prompt.prompt}</span>
              </h3>
              <p className="pp-user-card__prompt-answer">{block.prompt.answer}</p>
            </section>
          );
        }
        return (
          <div key={block.key} className="pp-user-card__photo">
            <img
              src={block.entry.image}
              alt=""
              draggable={false}
              onError={() => markBroken(block.entry.image)}
            />
          </div>
        );
      })}

      {igSnapshot.length > 0 ? (
        <section className="pp-user-card__ig-feed" aria-label="Instagram snapshot">
          <div className="pp-user-card__section-head">
            <h3 className="pp-user-card__section-title">Instagram</h3>
            {igHandle ? (
              <p className="pp-user-card__ig-feed-handle">@{igHandle}</p>
            ) : null}
          </div>
          <div className="pp-user-card__ig-feed-strip">
            {igSnapshot.map((item) => (
              <a
                key={item.id || item.permalink}
                className="pp-user-card__ig-feed-item"
                href={item.permalink}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                {item.thumbnailUrl ? (
                  <img src={item.thumbnailUrl} alt="" loading="lazy" draggable={false} />
                ) : (
                  <span className="pp-user-card__ig-feed-fallback">View</span>
                )}
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {pinterest ? (
        <section className="pp-user-card__pin-board" aria-label="Pinterest board">
          <h3 className="pp-user-card__pin-head">
            {pinterest.url ? (
              <a
                className="pp-user-card__pin-title-link"
                href={pinterest.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${pinterest.name || 'Board'} on Pinterest`}
                onClick={(event) => event.stopPropagation()}
              >
                <PinterestIcon className="pp-user-card__pin-mark" />
                <span className="pp-user-card__pin-name">
                  {pinterest.name || 'Pinterest'}
                </span>
              </a>
            ) : (
              <span className="pp-user-card__pin-title-link">
                <PinterestIcon className="pp-user-card__pin-mark" />
                <span className="pp-user-card__pin-name">
                  {pinterest.name || 'Pinterest'}
                </span>
              </span>
            )}
          </h3>
          <div className="pp-user-card__pin-grid">
            {[0, 1].map((column) => (
              <div className="pp-user-card__pin-col" key={column}>
                {pinterest.pins
                  .filter((_, index) => index % 2 === column)
                  .map((pin) => (
                    <a
                      key={pin.id}
                      className="pp-user-card__pin"
                      href={pin.link}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={pin.description || 'Pin on Pinterest'}
                      onClick={(event) => event.stopPropagation()}
                    >
                      {brokenSrcs[pin.imageUrl] ? (
                        <span className="pp-user-card__pin-fallback">Pin</span>
                      ) : (
                        <img
                          src={pin.imageUrl}
                          alt=""
                          loading="lazy"
                          draggable={false}
                          onError={() => markBroken(pin.imageUrl)}
                        />
                      )}
                    </a>
                  ))}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default UserCardContent;
