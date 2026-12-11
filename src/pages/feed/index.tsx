import React, { useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Cookies from "js-cookie";
import { apiFetch } from "../../api/client";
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
import { normalizeFeedImages } from "../../utils/feedImages";
import { normalizeHobbyList } from "./components/UserCard/tagLabels";
import { filterVerifiedUsers } from "./components/feedPreferenceHelpers";
import type {
  FeedImageEntry,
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

const Feed = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // `?preview=1` is intentional for mockup QA on Vercel previews as well as local.
  const previewMode = searchParams.get("preview") === "1";
  // `?skeleton=1` pins the loading shimmer for layout QA (KAN-57).
  const forceSkeleton = searchParams.get("skeleton") === "1";
  const { user: authUser, loading, isAuthenticated } = useAuth();
  const [loaded, setLoaded] = React.useState(false);
  const [feedError, setFeedError] = React.useState<string | null>(null);
  const [users, setUsers] = React.useState<FeedUsersMap>({});
  const [images, setImages] = React.useState<FeedImagesMap>({});
  const [match, setMatch] = React.useState<MatchPreview | null>(null);
  const [currPfp, setCurrPfp] = React.useState<string | null>(null);
  const [viewerHobbies, setViewerHobbies] = React.useState<string[]>([]);
  const [open, setOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);
  const [introOpen, setIntroOpen] = React.useState(false);
  const [coachOpen, setCoachOpen] = React.useState(false);
  const [coachPhase, setCoachPhase] = React.useState<FeedCoachPhase>("right");
  /** Mutated every scroll sample — FeedChrome reads this via rAF (no re-renders). */
  const scrollProgressRef = React.useRef(0);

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

  const reloadFeedCandidates = useCallback(() => {
    setFeedError(null);
    return apiFetch("/feed/", {
      method: "POST",
      body: JSON.stringify({}),
    })
      .then((response) => response.json())
      .then((data) => {
        setUsers(data["compatibleUsers"] ?? {});
        if (Cookies.get("needsOnboarding")) {
          setOpen(true);
        }
        const rawImages = data["images"] as FeedImagesMap | FeedImageEntry[] | undefined;
        if (rawImages && !Array.isArray(rawImages)) {
          const next: FeedImagesMap = {};
          Object.entries(rawImages).forEach(([email, entries]) => {
            next[email] = normalizeFeedImages(entries, email);
          });
          setImages(next);
        } else {
          setImages({});
        }
        setLoaded(true);
      })
      .catch((err) => {
        console.log(err);
        setFeedError("Couldn't load candidates. Refresh the page or try again.");
        setLoaded(true);
      });
  }, []);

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
    if (previewMode) {
      setUsers({ [PREVIEW_USER.email]: PREVIEW_USER });
      setImages({ [PREVIEW_USER.email]: PREVIEW_IMAGES });
      setViewerHobbies(PREVIEW_VIEWER_HOBBIES);
      setLoaded(true);
      return;
    }
    if (!loading && !isAuthenticated) {
      navigate("/", { replace: true });
      return;
    }
    if (isAuthenticated) {
      void reloadFeedCandidates();

      apiFetch("/feed/getUser", {
        method: "POST",
        body: JSON.stringify({}),
      })
        .then((response) => response.json())
        .then((data) => {
          const ownImages = normalizeFeedImages(
            data["images"],
            data?.user?.email
          );
          const pfp = ownImages[0]?.image;
          if (pfp) {
            preloadImage(pfp);
            setCurrPfp(pfp);
          }
          const hobbies = normalizeHobbyList(
            data?.user?.hobbies ?? data?.hobbies
          );
          if (hobbies.length) {
            setViewerHobbies(hobbies);
          }
        })
        .catch((err) => {
          console.log(err);
        });
    }
  }, [loading, isAuthenticated, navigate, previewMode, reloadFeedCandidates]);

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

  // Reset progress when the front card identity changes.
  const frontKey = userCards[0]?.key;
  useEffect(() => {
    scrollProgressRef.current = 0;
  }, [frontKey]);

  return (
    <div className="feed">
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
        onPreferencesSaved={() => {
          void reloadFeedCandidates();
        }}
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
