import React, { useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Cookies from "js-cookie";
import { apiFetch } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import UserCard from "./components/UserCard";
import { FeedStack } from "../../components/feed";
import "./styles.css";
import { styled } from '@mui/material/styles';
import CircularProgress from "@mui/material/CircularProgress";
import { motion } from "framer-motion";
import Onboarding from "./components/onboarding";
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import Tooltip, { tooltipClasses } from '@mui/material/Tooltip';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Button from "@mui/material/Button";
import { MatchOverlay } from "../../components/match";
import { preloadImage } from "../../components/match/preloadImage";
import type {
  FeedImagesMap,
  FeedUser,
  FeedUsersMap,
  MatchPreview,
} from "../../types/feed";

/** Dev-only fixture for `/feed?preview=1` visual QA against KAN-9 mockup. */
const PREVIEW_USER: FeedUser = {
  email: "preview@padpal.local",
  _id: "preview-user",
  name: "Alex",
  age: "2000-06-15",
  gender: "Woman",
  bio: "Looking for a roommate who’s down to explore the city and keep things tidy.",
  cleanlinessPreferences: "Very Important",
  smokerPreferences: "Don't care",
  guestPreferences: "Very Often",
  petPreferences: "No",
  hobbies: ["fashion", "photography", "cooking"],
};

const PREVIEW_IMAGES = [
  { image: "/sign-in/bubbles/card-0.jpeg" },
  { image: "/sign-in/bubbles/card-1.jpeg" },
  { image: "/sign-in/bubbles/card-2.jpeg" },
];

const LightTooltip = styled(
  ({ className, ...props }: React.ComponentProps<typeof Tooltip> & { className?: string }) => (
    <Tooltip {...props} classes={{ popper: className }} />
  )
)(({ theme }) => ({
  [`& .${tooltipClasses.tooltip}`]: {
    backgroundColor: theme.palette.common.white,
    color: 'rgba(0, 0, 0, 0.87)',
    boxShadow: theme.shadows[1],
    fontSize: '1rem',
    maxWidth: window.innerWidth <= 900 ? '18rem' : '40rem',
  },
}));


const Feed = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const previewMode =
    process.env.NODE_ENV === "development" && searchParams.get("preview") === "1";
  const { loading, isAuthenticated } = useAuth();
  const [loaded, setLoaded] = React.useState(false);
  const [feedError, setFeedError] = React.useState<string | null>(null);
  const [users, setUsers] = React.useState<FeedUsersMap>({});
  const [images, setImages] = React.useState<FeedImagesMap>({});
  const [match, setMatch] = React.useState<MatchPreview | null>(null);
  const [currPfp, setCurrPfp] = React.useState<string | null>(null);
  const [viewerHobbies, setViewerHobbies] = React.useState<string[]>([]);
  const [open, setOpen] = React.useState(false);
  const [openTooltip, setOpenTooltip] = React.useState(false);

  const handleTooltipClose = useCallback(() => {
    setOpenTooltip(false);
  }, []);

  const handleTooltipOpen = useCallback(() => {
    setOpenTooltip(true);
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (previewMode) {
      setUsers({ [PREVIEW_USER.email]: PREVIEW_USER });
      setImages({ [PREVIEW_USER.email]: PREVIEW_IMAGES });
      setViewerHobbies(["fashion", "photography", "hiking"]);
      setLoaded(true);
      return;
    }
    if (!loading && !isAuthenticated) {
      navigate("/", { replace: true });
      return;
    }
    if (isAuthenticated) {
      setFeedError(null);
      apiFetch("/feed/", {
        method: "POST",
        body: JSON.stringify({}),
      })
        .then((response) => response.json())
        .then((data) => {
          setUsers(data["compatibleUsers"] ?? {});
          if (Cookies.get("needsOnboarding")) {
            setOpen(true);
          }
          setImages(data["images"] ?? {});
          setLoaded(true);
        })
        .catch((err) => {
          console.log(err);
          setFeedError("Couldn't load candidates. Refresh the page or try again.");
          setLoaded(true);
        });

      apiFetch("/feed/getUser", {
        method: "POST",
        body: JSON.stringify({}),
      })
        .then((response) => response.json())
        .then((data) => {
          const pfp = data["images"]?.[0]?.image;
          if (pfp) {
            preloadImage(pfp);
            setCurrPfp(pfp);
          }
          const hobbies = data?.user?.hobbies ?? data?.hobbies;
          if (Array.isArray(hobbies)) {
            setViewerHobbies(hobbies.filter((h: unknown) => typeof h === "string"));
          }
        })
        .catch((err) => {
          console.log(err);
        });
    }
  }, [loading, isAuthenticated, navigate, previewMode]);

  const closeMatchScreen = useCallback(() => {
    setMatch(null);
  }, []);

  const handleMatchChat = useCallback(() => {
    setMatch(null);
    navigate("/chat");
  }, [navigate]);

  useEffect(() => {
    if (currPfp) preloadImage(currPfp);
  }, [currPfp]);

  useEffect(() => {
    Object.values(users).forEach((user: FeedUser) => {
      const src = images[user.email]?.[0]?.image;
      if (src) preloadImage(src);
    });
  }, [users, images]);

  const userCards = useMemo(() => {
    return Object.entries(users).map(([key, user]: [string, FeedUser]) => ({
      key,
      user,
      images: images[user.email],
    }));
  }, [users, images]);

  return (
    <div className="feed gradient-background">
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
      {(isAuthenticated || previewMode) && (
        <>
          {!previewMode ? (
            <Onboarding open={open} handleClose={handleClose} />
          ) : null}

          {loaded && Object.keys(users).length > 0 && !previewMode ? (
            <ClickAwayListener onClickAway={handleTooltipClose}>
              <div>
                <LightTooltip
                  placement="left-start"
                  title={
                    <React.Fragment>
                      {window.innerWidth > 900 &&
                        "Click the ← arrow on your keyboard to decline, and → to match. Use the ↑ and ↓ arrows to toggle through pictures."}
                      {window.innerWidth <= 900 &&
                        "Swipe left to decline, and swipe right to match."}
                    </React.Fragment>
                  }
                  onClose={handleTooltipClose}
                  open={openTooltip}
                  disableFocusListener
                  disableHoverListener
                  disableTouchListener
                  slotProps={{
                    popper: {
                      modifiers: [
                        {
                          name: "offset",
                          options: {
                            offset:
                              window.innerWidth <= 900 ? [0, -14] : [0, 0],
                          },
                        },
                      ],
                    },
                  }}
                >
                  <Button className="helpTooltip" onClick={handleTooltipOpen}>
                    <HelpOutlineOutlinedIcon fontSize="large" />
                  </Button>
                </LightTooltip>
              </div>
            </ClickAwayListener>
          ) : null}

          <FeedStack
            items={userCards}
            isLoading={!loaded}
            isEmpty={loaded && userCards.length === 0}
            loadingSlot={
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                style={{ textAlign: "center" }}
              >
                <CircularProgress
                  size="10rem"
                  style={{ color: "white", marginBottom: "2rem" }}
                  sx={{
                    "--CircularProgress-thickness": "24px",
                  }}
                />
                <h1>Gathering Candidates...</h1>
              </motion.div>
            }
            emptySlot={
              feedError ? (
                <div className="pp-feed-stack__empty" style={{ textAlign: "center" }}>
                  <h1 className="pp-feed-stack__empty-title">{feedError}</h1>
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
