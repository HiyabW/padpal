/**
 * @fileoverview Home feed: the swipeable candidate stack with filters, undo, match overlay,
 * first-run intro and swipe hint. `?preview=1` and `?skeleton=1` render fixtures for QA.
 */

import React, { useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Cookies from "js-cookie";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../api/queryClient";
import {
  FEED_STALE_MS,
  fetchFeed,
  fetchFreshFeed,
  fetchOwnProfile,
  type FeedData,
} from "../../api/queries";
import { useAuth } from "../../context/AuthContext";
import UserCard from "./components/UserCard";
import FeedChrome from "./components/FeedChrome";
import FeedSettingsSheet from "./components/FeedSettingsSheet";
import FeedIntro from "./components/FeedIntro";
import FeedSwipeCoach, { type FeedCoachPhase } from "./components/FeedSwipeCoach";
import { dismissFeedIntro, feedIntroPending } from "./components/feedIntroStorage";
import {
  armFeedCoachForReturn,
  clearFeedCoachReturn,
  dismissFeedCoach,
  feedCoachPending,
  feedCoachReturnArmed,
  markFeedCoachPending,
} from "./components/feedCoachStorage";
import { FeedStack } from "../../components/feed";
import "./styles.css";
import Onboarding from "./components/onboarding";
import { MatchOverlay } from "../../components/match";
import { preloadImage } from "../../components/match/preloadImage";
import { FeedSkeleton } from "../../components/skeleton";
import { normalizeHobbyList } from "./components/UserCard/tagLabels";
import { filterVerifiedUsers } from "./components/feedPreferenceHelpers";
import { useFeedNextPage } from "./feedPaging";
import { markSwiped, withoutSwiped } from "./sessionSwipes";
import { PULL_THRESHOLD_PX, usePullToRefresh } from "./usePullToRefresh";
import CircularProgress from "@mui/material/CircularProgress";
import { previewIntegrations } from "./components/UserCard/integrations/previewIntegrations";
import type {
  FeedImagesMap,
  FeedUser,
  FeedUsersMap,
  MatchPreview,
} from "../../types/feed";

/** Dev-only fixture for `/feed?preview=1` visual QA against KAN-64 mockups. */
const PREVIEW_USER: FeedUser = {
  email: "preview@padpal.local",
  _id: "preview-user",
  name: "Heyab",
  age: "2000-06-15",
  gender: "Woman",
  bio: "hi everyone! i've lived in la my whole life but hoping to be friends with my roomie so we can explore the city together :-)",
  cleanlinessPreferences: "Very Important",
  smokerPreferences: "Don't care",
  guestPreferences: "Very Often",
  petPreferences: "No",
  hobbies: ["fashion", "makeup", "film", "photography"],
  newHere: true,
  isVerified: true,
  points: 1300,
  createdAt: new Date().toISOString(),
  instagram: "https://instagram.com/",
  twitter: "https://x.com/",
  tiktok: "https://www.tiktok.com/@",
  prompts: [
    {
      emoji: "🌶️",
      prompt: "My biggest hear me out...",
      answer: "peppa pig and i will not be explaining any further ✋.",
    },
  ],
};

// Viewer hobbies for preview shared-interest chips (fashion / makeup / film).
const PREVIEW_VIEWER_HOBBIES = ["fashion", "makeup", "film", "hiking"];

const PREVIEW_IMAGES = [
  { image: "/sign-in/bubbles/card-0.jpeg" },
  { image: "/sign-in/bubbles/card-1.jpeg" },
  { image: "/sign-in/bubbles/card-2.jpeg" },
];

/**
 * Feed screen backed by the cached feed query.
 * @returns The feed page.
 */
const Feed = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // `?preview=1` is intentional for mockup QA on Vercel previews as well as local.
  const previewMode = searchParams.get("preview") === "1";
  const previewHub = searchParams.get("hub");
  // `?skeleton=1` pins the loading shimmer for layout QA (KAN-57).
  const forceSkeleton = searchParams.get("skeleton") === "1";
  const { user: authUser, loading, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const userId = authUser?.id ? String(authUser.id) : "";
  const queriesEnabled = !previewMode && isAuthenticated && Boolean(userId);
  const feedQuery = useQuery({
    queryKey: queryKeys.feed(userId),
    queryFn: fetchFeed,
    enabled: queriesEnabled,
    staleTime: FEED_STALE_MS,
    refetchOnWindowFocus: true,
  });
  const ownProfileQuery = useQuery({
    queryKey: queryKeys.ownProfile(userId),
    queryFn: fetchOwnProfile,
    enabled: queriesEnabled,
  });
  const [match, setMatch] = React.useState<MatchPreview | null>(null);
  const [open, setOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);
  const [introOpen, setIntroOpen] = React.useState(false);
  const [coachOpen, setCoachOpen] = React.useState(false);
  const [coachPhase, setCoachPhase] = React.useState<FeedCoachPhase>("right");
  /** Mutated every scroll sample — FeedChrome reads this via rAF (no re-renders). */
  const scrollProgressRef = React.useRef(0);
  const feedRef = React.useRef<HTMLDivElement | null>(null);

  const queueSwipeCoach = useCallback(() => {
    if (previewMode) return;
    const userId = authUser?.id ? String(authUser.id) : "";
    if (!userId) return;
    markFeedCoachPending(userId);
    if (Cookies.get("needsOnboarding")) return;
    if (feedIntroPending(userId)) return;
    setCoachOpen(true);
  }, [authUser?.id, previewMode]);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  const acknowledgeLegacyOnboarding = useCallback(() => {
    setOpen(false);
    queueSwipeCoach();
  }, [queueSwipeCoach]);

  const handleScrollProgress = useCallback((percent: number) => {
    scrollProgressRef.current = percent;
  }, []);

  const users: FeedUsersMap = useMemo(
    () =>
      previewMode
        ? {
            [PREVIEW_USER.email]: {
              ...PREVIEW_USER,
              integrations: previewIntegrations(previewHub),
            },
          }
        : withoutSwiped(userId, feedQuery.data?.users ?? {}),
    [previewMode, previewHub, userId, feedQuery.data?.users]
  );
  const images: FeedImagesMap = useMemo(
    () => (previewMode ? { [PREVIEW_USER.email]: PREVIEW_IMAGES } : feedQuery.data?.images ?? {}),
    [previewMode, feedQuery.data?.images]
  );
  const loaded = previewMode || (queriesEnabled && !feedQuery.isPending);
  const feedError =
    feedQuery.isError && !feedQuery.data
      ? "Couldn't load candidates. Refresh the page or try again."
      : null;
  const currPfp = previewMode ? null : ownProfileQuery.data?.images[0]?.image ?? null;
  const viewerHobbies = useMemo(() => {
    if (previewMode) return PREVIEW_VIEWER_HOBBIES;
    return normalizeHobbyList(ownProfileQuery.data?.hobbies);
  }, [previewMode, ownProfileQuery.data?.hobbies]);

  // Swipes edit the cached stack so a revisit doesn't bring back cards already swiped.
  const setUsers = useCallback<React.Dispatch<React.SetStateAction<FeedUsersMap>>>(
    (action) => {
      queryClient.setQueryData<FeedData>(queryKeys.feed(userId), (prev) => {
        if (!prev) return prev;
        const nextUsers = typeof action === "function" ? action(prev.users) : action;
        markSwiped(
          userId,
          Object.keys(prev.users).filter((email) => !(email in nextUsers))
        );
        return { ...prev, users: nextUsers };
      });
    },
    [queryClient, userId]
  );

  const reloadFeedCandidates = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.feed(userId) });
  }, [queryClient, userId]);

  const refreshFeed = useCallback(async () => {
    const fresh = await fetchFreshFeed();
    queryClient.setQueryData<FeedData>(queryKeys.feed(userId), fresh);
  }, [queryClient, userId]);

  const pull = usePullToRefresh({
    containerRef: feedRef,
    enabled:
      queriesEnabled &&
      loaded &&
      !settingsOpen &&
      !match &&
      !introOpen &&
      !coachOpen &&
      !open,
    onRefresh: refreshFeed,
  });
  const pullProgress = Math.min(1, pull.distance / PULL_THRESHOLD_PX);

  const feedUpdatedAt = feedQuery.dataUpdatedAt;
  useEffect(() => {
    if (feedUpdatedAt && Cookies.get("needsOnboarding")) setOpen(true);
  }, [feedUpdatedAt]);

  useEffect(() => {
    setVerifiedOnly(authUser?.verifiedOnly === true);
  }, [authUser?.verifiedOnly]);

  useEffect(() => {
    const userId = authUser?.id ? String(authUser.id) : "";
    const coachOnReturn = Boolean(userId) && feedCoachReturnArmed(userId);

    if (previewMode) {
      if (searchParams.get("coach") !== "1") return;
      if (loading && !userId) return;
      if (coachOnReturn) {
        setIntroOpen(false);
        setCoachOpen(true);
        return;
      }
      setIntroOpen(true);
      setCoachOpen(true);
      return;
    }
    if (!userId) return;
    if (coachOnReturn && !Cookies.get("needsOnboarding")) {
      setIntroOpen(false);
      setCoachOpen(true);
      return;
    }
    if (feedIntroPending(userId)) {
      setIntroOpen(true);
      return;
    }
    if (!Cookies.get("needsOnboarding") && feedCoachPending(userId)) {
      setCoachOpen(true);
    }
  }, [previewMode, authUser?.id, searchParams, loading]);

  const dismissIntro = useCallback(() => {
    if (!previewMode && authUser?.id) dismissFeedIntro(String(authUser.id));
    setIntroOpen(false);
    queueSwipeCoach();
  }, [authUser?.id, previewMode, queueSwipeCoach]);

  const openIntroSettings = useCallback(() => {
    const userId = authUser?.id ? String(authUser.id) : "";
    if (userId) dismissFeedIntro(userId);
    armFeedCoachForReturn(userId);
    setIntroOpen(false);
    setCoachOpen(false);
    navigate("/viewProfile?settings=1");
  }, [authUser?.id, navigate]);

  const acknowledgeCoach = useCallback(() => {
    clearFeedCoachReturn();
    if (authUser?.id) dismissFeedCoach(String(authUser.id));
    setCoachOpen(false);
  }, [authUser?.id]);

  useEffect(() => {
    if (!previewMode && !loading && !isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [loading, isAuthenticated, navigate, previewMode]);

  const closeMatchScreen = useCallback(() => {
    setMatch(null);
  }, []);

  const handleMatchChat = useCallback(() => {
    const partnerId = match?.id;
    const preview = match
      ? { id: match.id, name: match.name, pfp: match.pfp }
      : null;
    setMatch(null);
    if (partnerId) {
      navigate(`/chat?user=${encodeURIComponent(partnerId)}`, {
        state: { matchPreview: preview },
      });
      return;
    }
    navigate("/chat");
  }, [navigate, match]);

  useEffect(() => {
    if (currPfp) preloadImage(currPfp);
  }, [currPfp]);

  useEffect(() => {
    Object.values(users).forEach((user: FeedUser) => {
      const src = images[user.email]?.[0]?.image;
      if (src) preloadImage(src);
    });
  }, [users, images]);

  const visibleUsers = useMemo(
    () => filterVerifiedUsers(users, verifiedOnly),
    [users, verifiedOnly]
  );

  const userCards = useMemo(() => {
    return Object.entries(visibleUsers).map(([key, user]: [string, FeedUser]) => ({
      key,
      user,
      images: images[user.email],
    }));
  }, [visibleUsers, images]);

  useFeedNextPage({
    queryClient,
    userId,
    data: feedQuery.data,
    visibleCount: userCards.length,
    enabled: queriesEnabled,
  });

  // Reset progress when the front card identity changes.
  const frontKey = userCards[0]?.key;
  useEffect(() => {
    scrollProgressRef.current = 0;
  }, [frontKey]);

  return (
    <div
      ref={feedRef}
      className={`feed${pull.distance > 0 && !pull.refreshing ? " feed--pulling" : ""}`}
      style={{ "--pp-feed-pull": `${pull.distance}px` } as React.CSSProperties}
    >
      <MatchOverlay
        open={Boolean(match && currPfp)}
        currentUser={{ image: currPfp ?? "" }}
        matchedUser={{
          name: match?.name ?? "",
          image: match?.pfp ?? "",
        }}
        onChat={handleMatchChat}
        onClose={closeMatchScreen}
      />
      <FeedIntro
        open={introOpen}
        onDismiss={dismissIntro}
        onSetup={openIntroSettings}
      />
      <FeedSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        verifiedOnly={verifiedOnly}
        onVerifiedOnlyChange={setVerifiedOnly}
        onPreferencesSaved={reloadFeedCandidates}
      />
      {(isAuthenticated || previewMode) && (
        <>
          {!previewMode ? (
            <Onboarding
              open={open}
              handleClose={handleClose}
              onAcknowledged={acknowledgeLegacyOnboarding}
            />
          ) : null}

          <FeedSwipeCoach
            open={coachOpen && !introOpen && !open}
            phase={coachPhase}
            onDone={acknowledgeCoach}
          />

          <FeedChrome
            progressRef={scrollProgressRef}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="pp-feed-ptr" aria-hidden={!pull.refreshing}>
            {pull.distance > 0 || pull.refreshing ? (
              <div
                className="pp-feed-ptr__spinner"
                role={pull.refreshing ? "status" : undefined}
                aria-label={pull.refreshing ? "Refreshing feed" : undefined}
                style={{ opacity: pull.refreshing ? 1 : pullProgress }}
              >
                <CircularProgress
                  size={24}
                  color="inherit"
                  variant={pull.refreshing ? "indeterminate" : "determinate"}
                  value={pullProgress * 100}
                />
              </div>
            ) : null}
          </div>

          <FeedStack
            items={userCards}
            isLoading={!loaded || forceSkeleton}
            isEmpty={loaded && !forceSkeleton && userCards.length === 0}
            loadingSlot={
              <div className="pp-feed-stack">
                <div className="pp-feed-stack__cards">
                  <FeedSkeleton />
                </div>
              </div>
            }
            emptySlot={
              feedError ? (
                <div className="pp-feed-stack__empty" style={{ textAlign: "center" }}>
                  <h1 className="pp-feed-stack__empty-title">{feedError}</h1>
                </div>
              ) : verifiedOnly ? (
                <div className="pp-feed-stack__empty" style={{ textAlign: "center" }}>
                  <h1 className="pp-feed-stack__empty-title">
                    No verified people in your feed right now.
                  </h1>
                </div>
              ) : undefined
            }
            renderCard={(item, meta) => (
              <UserCard
                key={item.key}
                user={item.user}
                users={users}
                setUsers={setUsers}
                setMatch={setMatch}
                images={item.images}
                isFront={meta.isFront}
                stackRotateOffset={meta.stackRotateOffset}
                viewerHobbies={viewerHobbies}
                onScrollProgress={
                  meta.isFront ? handleScrollProgress : undefined
                }
                coachActive={coachOpen && !introOpen && !open && meta.isFront}
                onCoachPhase={meta.isFront ? setCoachPhase : undefined}
              />
            )}
          />
        </>
      )}
      {!previewMode && !loading && !isAuthenticated && (
        <div className="p-4 centeredDiv">
          Session expired, please log back in.
        </div>
      )}
    </div>
  );
};
export default Feed;
