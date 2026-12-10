import React, { useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { apiFetch } from "../../../../api/client";
import {
  ActionBar,
  SwipeCard,
  SwipeEdgeGlow,
  useSwipeGesture,
} from "../../../../components/swipe";
import UserCardContent from "./UserCardContent";
import "./styles.css";
import type { FeedImageEntry, FeedUser, FeedUsersMap, MatchPreview } from "../../../../types/feed";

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
};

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
}: UserCardProps) => {
  const isViewProfile = feedOrViewProfile === "view profile";
  const isFront = isViewProfile ? true : Boolean(isFrontProp);
  const enabled = feedOrViewProfile === "feed";
  const stackRotateOffset = isViewProfile ? 0 : stackRotateOffsetProp;
  const scrollRef = useRef<HTMLDivElement | null>(null);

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
            setMatch?.({ name: user.name ?? "", pfp: images[0]?.image ?? "" });
          }
        })
        .catch(console.log);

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
    isActive: isFront,
    onSwipeLeft: () => handleSwipe(false),
    onSwipeRight: () => handleSwipe(true),
    stackRotateOffset,
  });

  useEffect(() => {
    if (!isFront || !onScrollProgress) return;
    const el = scrollRef.current;
    if (!el) return;

    const report = () => {
      const max = el.scrollHeight - el.clientHeight;
      const pct = max <= 0 ? 0 : (el.scrollTop / max) * 100;
      onScrollProgress(pct);
    };

    report();
    el.addEventListener("scroll", report, { passive: true });
    window.addEventListener("resize", report);
    return () => {
      el.removeEventListener("scroll", report);
      window.removeEventListener("resize", report);
    };
  }, [isFront, onScrollProgress, user.email]);

  return (
    <>
      <SwipeEdgeGlow gesture={gesture} active={enabled && isFront} />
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
      >
        <div className="userFeedCardClip">
          <div className="userFeedCardScroll" ref={scrollRef}>
            <SwipeCard gesture={gesture} isStacked={!isFront}>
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
      </motion.div>
    </>
  );
};

export default React.memo(UserCard);
