import React, { useMemo, useState } from 'react';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';
import { useAuth } from '../../../../context/AuthContext';
import { appNavigate } from '../../../../navigation';
import { normalizeFeedImages } from '../../../../utils/feedImages';
import type { FeedImageEntry, FeedUser } from '../../../../types/feed';
import {
  ageFromBirthday,
  hobbyChipLabel,
  lifestyleTagsFromUser,
  sharedHobbyTags,
} from './tagLabels';
import './styles.css';

export type UserCardContentProps = {
  user: FeedUser;
  images: FeedImageEntry[];
  feedOrViewProfile?: string;
  isActive?: boolean;
  /** Current viewer hobbies — used for “You guys both like…” chips. */
  viewerHobbies?: string[];
};

type SocialLink = { key: string; href: string; label: string; mark: string };

function socialLinksFromUser(user: FeedUser): SocialLink[] {
  const links: SocialLink[] = [];
  const ig = user.instagram ?? user.instagramUrl;
  const x = user.twitter ?? user.x ?? user.twitterUrl;
  const tiktok = user.tiktok ?? user.tiktokUrl;
  if (typeof ig === 'string' && ig.trim()) {
    links.push({ key: 'ig', href: ig.trim(), label: 'Instagram', mark: 'IG' });
  }
  if (typeof x === 'string' && x.trim()) {
    links.push({ key: 'x', href: x.trim(), label: 'X', mark: '𝕏' });
  }
  if (typeof tiktok === 'string' && tiktok.trim()) {
    links.push({
      key: 'tiktok',
      href: tiktok.trim(),
      label: 'TikTok',
      mark: 'TT',
    });
  }
  return links;
}

function readPoints(user: FeedUser): number | null {
  const raw = user.points ?? user.score ?? user.padPoints;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() && Number.isFinite(Number(raw))) {
    return Number(raw);
  }
  return null;
}

function isNewHere(user: FeedUser): boolean {
  if (user.newHere === true || user.isNew === true) return true;
  if (typeof user.badge === 'string' && /new here/i.test(user.badge)) return true;
  return false;
}

/**
 * Home-feed / profile card body for KAN-9 screenshots.
 * Real feed fields only — badges/points/socials render when present on the user.
 */
function UserCardContent({
  user,
  images,
  feedOrViewProfile = 'feed',
  viewerHobbies = [],
}: UserCardContentProps) {
  const { user: authUser } = useAuth();
  const currentUserId = authUser?.id;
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
  // Shared interests are a feed-only cue (“you + this candidate”), never own/other profile.
  const onFeed = feedOrViewProfile === 'feed';
  const commonHobbies = useMemo(
    () => (onFeed ? sharedHobbyTags(user.hobbies, viewerHobbies) : []),
    [onFeed, user.hobbies, viewerHobbies]
  );
  const socials = useMemo(() => socialLinksFromUser(user), [user]);
  const points = readPoints(user);
  const showNewHere = isNewHere(user);
  const isOwnProfile = Boolean(
    currentUserId && String(user._id) === String(currentUserId)
  );
  const hasCommon = onFeed && commonHobbies.length > 0;

  const markBroken = (src: string | undefined) => {
    if (!src) return;
    setBrokenSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const nameLine = `${user.name ?? 'PadPal'}${age != null ? `, ${age}` : ''}`;

  const handleShare = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/viewProfile?id=${encodeURIComponent(
            String(user._id ?? user.email)
          )}`
        : '';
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

  return (
    <div className="pp-user-card">
      <div
        className={[
          'pp-user-card__hero',
          hasCommon && 'pp-user-card__hero--with-common',
        ]
          .filter(Boolean)
          .join(' ')}
      >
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

          <button
            type="button"
            className="pp-user-card__share"
            aria-label={`Share ${user.name ?? 'profile'}`}
            onClick={handleShare}
          >
            <IosShareRoundedIcon className="pp-user-card__share-icon" />
          </button>

          <div className="pp-user-card__hero-footer">
            {showNewHere ? (
              <span className="pp-user-card__badge">New here</span>
            ) : null}

            <div className="pp-user-card__hero-meta-row">
              <div className="pp-user-card__identity">
                <h2 className="pp-user-card__name">
                  {nameLine}
                  <PersonOutlineRoundedIcon
                    className="pp-user-card__name-icon"
                    fontSize="small"
                    aria-hidden
                  />
                </h2>
                {points != null ? (
                  <p className="pp-user-card__points" aria-label={`${points} points`}>
                    <span aria-hidden>🐝</span> {points}
                  </p>
                ) : null}
              </div>
              {socials.length > 0 ? (
                <div className="pp-user-card__socials">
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
                      {s.mark}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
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
                  {hobbyChipLabel(hobby)}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <section className="pp-user-card__section">
        <div className="pp-user-card__section-head">
          <h3 className="pp-user-card__section-title">About Me</h3>
          {isOwnProfile && feedOrViewProfile !== 'feed' ? (
            <button
              type="button"
              className="pp-user-card__edit"
              onClick={() => appNavigate('/editProfile')}
            >
              Edit Profile
            </button>
          ) : null}
        </div>
        {user.bio ? <p className="pp-user-card__bio">{user.bio}</p> : null}
        {tags.length > 0 ? (
          <div className="pp-user-card__tags">
            {tags.map((tag) => (
              <span key={tag.key} className="pp-user-card__tag">
                {tag.label}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      {rest.map((entry, index) => (
        <div key={`${entry.image}-${index}`} className="pp-user-card__photo">
          <img
            src={entry.image}
            alt=""
            draggable={false}
            onError={() => markBroken(entry.image)}
          />
        </div>
      ))}
    </div>
  );
}

export default UserCardContent;
