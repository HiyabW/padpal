/**
 * @fileoverview Swipeable feed profile card: swipe/match handling, the first-run preview drag,
 * and live scroll progress for the top bar.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion } from "framer-motion";
import { apiFetch } from "../../../../api/client";
import {
  ActionBar,
  SwipeCard,
  SwipeEdgeGlow,
  useSwipeGesture,
} from "../../../../components/swipe";
import UserCardContent from "./UserCardContent";
import { useNoTopOverscroll } from "./useNoTopOverscroll";
import { FeedCoachHand, type FeedCoachPhase } from "../FeedSwipeCoach";
import "./styles.css";
import type { FeedImageEntry, FeedUser, FeedUsersMap, MatchPreview } from "../../../../types/feed";

const STACKED_SCALE = 0.95;
const STACK_GROW_TRANSITION = { type: "spring", stiffness: 380, damping: 34 } as const;

type UserCardProps = {
  isFront?: boolean;
  stackRotateOffset?: number;
  user: FeedUser;
  users: FeedUsersMap;
  setUsers: React.Dispatch<React.SetStateAction<FeedUsersMap>>;
  images: FeedImageEntry[];
  setMatch?: (match: MatchPreview) => void;
  feedOrViewProfile?: string;
  viewerHobbies?: string[];
  /** Reports 0–100 scroll progress for the front card (KAN-9 chrome bar). */
  onScrollProgress?: (percent: number) => void;
  /** First-run preview drag. Moves the card without committing a match. */
  coachActive?: boolean;
  onCoachPhase?: (phase: FeedCoachPhase) => void;
};

/** Ease-out curve for the first-run preview drag. */
const COACH_EASE = [0.22, 1, 0.36, 1] as const;
const COACH_MAX_TRAVEL_PX = 140;
/** Frames without movement before scroll sampling stops. */
const SCROLL_STILL_FRAMES = 8;

/**
 * Profile card for the feed (swipeable when in front) or for viewing a profile.
 * @param props - Candidate, photos, stack position, feed state setters and coach/scroll callbacks.
 * @returns The card.
 */
const UserCard = ({
  isFront: isFrontProp,
  stackRotateOffset: stackRotateOffsetProp = 0,
  user,
  users,
  setUsers,
  images,
  setMatch,
  feedOrViewProfile = "feed",
  viewerHobbies = [],
  onScrollProgress,
  coachActive = false,
  onCoachPhase,
}: UserCardProps) => {
  const isViewProfile = feedOrViewProfile === "view profile";
  const isFront = isViewProfile ? true : Boolean(isFrontProp);
  const coaching = coachActive && isFront && !isViewProfile;
  const enabled = feedOrViewProfile === "feed" && !coaching;
  const [coachPhase, setCoachPhase] = useState<FeedCoachPhase>("right");
  const onCoachPhaseRef = useRef(onCoachPhase);
  onCoachPhaseRef.current = onCoachPhase;
  const publishCoachPhase = useCallback((phase: FeedCoachPhase) => {
    setCoachPhase(phase);
    onCoachPhaseRef.current?.(phase);
  }, []);
  const stackRotateOffset = isViewProfile ? 0 : stackRotateOffsetProp;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  useNoTopOverscroll(scrollRef, { dragStretch: isViewProfile });

  const handleSwipe = useCallback(
    (isAMatch: boolean) => {
      apiFetch("/match/saveMatch", {
        method: "POST",
        body: JSON.stringify({ to: user._id, isAMatch }),
      })
        .then((r) => r.json())
        .then(() =>
          apiFetch("/match/getMatch", {
            method: "POST",
            body: JSON.stringify({ to: user._id }),
          })
        )
        .then((r) => r.json())
        .then((data) => {
          if (data.isAMatch) {
            setMatch?.({
              id: String(user._id ?? ""),
              name: user.name ?? "",
              pfp: images[0]?.image ?? "",
            });
          }
        })
        .catch(console.error);

      setUsers((prev) => {
        const next = { ...prev };
        delete next[user.email];
        return next;
      });
    },
    [user, images, setMatch, setUsers]
  );

  const gesture = useSwipeGesture({
    enabled,
    isActive: isFront && !coaching,
    onSwipeLeft: () => handleSwipe(false),
    onSwipeRight: () => handleSwipe(true),
    stackRotateOffset,
  });

  useEffect(() => {
    if (!coaching) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      publishCoachPhase("right");
      gesture.x.set(0);
      return undefined;
    }

    let stopped = false;
    let running: { stop: () => void } | undefined;
    /**
     * Ends the current pause early; replaced by each sleep.
     */
    let wake = () => {};

    /**
     * Pause between preview moves that cleanup can cut short.
     * @param ms - Pause length.
     * @returns Resolves after the pause or on cleanup.
     */
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        wake = () => {
          window.clearTimeout(id);
          resolve();
        };
      });

    /**
     * Animates the card to an offset for the preview drag.
     * @param target - X offset in px.
     * @param phase - Direction shown to the user.
     * @param duration - Animation length in seconds.
     * @returns Resolves when the move finishes.
     */
    const go = async (target: number, phase: FeedCoachPhase, duration: number) => {
      if (stopped) return;
      publishCoachPhase(phase);
      const controls = animate(gesture.x, target, {
        duration,
        ease: COACH_EASE,
      });
      running = controls;
      await controls;
    };

    /**
     * Repeats the right-then-left preview drag until the coach closes.
     * @returns Resolves when stopped.
     */
    const loop = async () => {
      const travel = Math.min(COACH_MAX_TRAVEL_PX, gesture.threshold + 8);
      while (!stopped) {
        await go(travel, "right", 0.85);
        await sleep(1050);
        await go(0, "right", 0.5);
        await sleep(200);
        await go(-travel, "left", 0.85);
        await sleep(1050);
        await go(0, "left", 0.5);
        await sleep(280);
      }
    };

    void loop();

    return () => {
      stopped = true;
      wake();
      running?.stop();
      gesture.x.set(0);
    };
  }, [coaching, gesture.threshold, gesture.x, publishCoachPhase]);

  useEffect(() => {
    if (!isFront || !onScrollProgress) return;
    const el = scrollRef.current;
    if (!el) return;

    let raf = 0;
    let sampling = false;
    let lastTop = el.scrollTop;
    let stillFrames = 0;

    /**
     * Scroll position of the card as a percentage.
     * @returns 0 to 100.
     */
    const readPercent = () => {
      const max = el.scrollHeight - el.clientHeight;
      return max <= 0 ? 0 : (el.scrollTop / max) * 100;
    };

    /**
     * Stops the per-frame scroll sampling.
     */
    const stopSampling = () => {
      sampling = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    // iOS often withholds `scroll` events during momentum; sample scrollTop
    // every frame until the position settles so the chrome bar stays live.
    /**
     * Reports scroll progress each frame until the position settles (iOS withholds scroll events during momentum).
     */
    const sample = () => {
      const top = el.scrollTop;
      onScrollProgress(readPercent());
      if (Math.abs(top - lastTop) < 0.5) {
        stillFrames += 1;
      } else {
        stillFrames = 0;
        lastTop = top;
      }
      if (stillFrames >= SCROLL_STILL_FRAMES) {
        stopSampling();
        return;
      }
      raf = requestAnimationFrame(sample);
    };

    /**
     * Starts sampling on scroll or touch.
     */
    const kick = () => {
      lastTop = el.scrollTop;
      stillFrames = 0;
      onScrollProgress(readPercent());
      if (sampling) return;
      sampling = true;
      raf = requestAnimationFrame(sample);
    };

    onScrollProgress(readPercent());
    el.addEventListener("scroll", kick, { passive: true });
    el.addEventListener("touchstart", kick, { passive: true });
    el.addEventListener("touchmove", kick, { passive: true });
    el.addEventListener("wheel", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      stopSampling();
      el.removeEventListener("scroll", kick);
      el.removeEventListener("touchstart", kick);
      el.removeEventListener("touchmove", kick);
      el.removeEventListener("wheel", kick);
      window.removeEventListener("resize", kick);
    };
  }, [isFront, onScrollProgress, user.email]);

  return (
    <>
      <SwipeEdgeGlow gesture={gesture} active={feedOrViewProfile === "feed" && isFront} />
      <motion.div
        className={[
          "userFeedCardDiv",
          isFront && "userFeedCardDiv--front",
          !isFront && "userFeedCardDiv--back",
          feedOrViewProfile !== "feed" ? "viewProfile" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={gesture.shellStyle}
        initial={false}
        animate={{ scale: isFront ? 1 : STACKED_SCALE }}
        transition={STACK_GROW_TRANSITION}
      >
        <div className="userFeedCardClip">
          <div className="userFeedCardScroll" ref={scrollRef}>
            <SwipeCard gesture={gesture} isStacked={!isFront} scaleWhenStacked={false}>
              <UserCardContent
                user={user}
                images={images}
                feedOrViewProfile={feedOrViewProfile}
                isActive={isFront}
                viewerHobbies={viewerHobbies}
              />
              {enabled && (
                <ActionBar
                  onReject={() =>
                    gesture.swipeProgrammatic("left", { slow: true })
                  }
                  onMatch={() =>
                    gesture.swipeProgrammatic("right", { slow: true })
                  }
                  onReport={() => {}}
                  disabled={!isFront}
                />
              )}
            </SwipeCard>
          </div>
        </div>
        {coaching ? <FeedCoachHand phase={coachPhase} /> : null}
      </motion.div>
    </>
  );
};

export default React.memo(UserCard);
