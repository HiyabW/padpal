import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import ChatBubbleIcon from "@mui/icons-material/ChatBubble";
import PersonIcon from "@mui/icons-material/Person";
import GroupsIcon from "@mui/icons-material/Groups";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import React, { useEffect, useMemo, useState } from "react";
import "./styles.css";
import Cookies from "js-cookie";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { apiFetch } from "../../utils/apiFetch";
import ProfileSettings from "../profileSettings";

const iconSx = { fontSize: "var(--icon-md)" };

function getDisplayUsername(user) {
  if (!user) return "";
  return user.username || user.name || user.email?.split("@")[0] || "profile";
}

const NavBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const profileId = searchParams.get("id");
  const ownId = Cookies.get("id");
  const isProfilePage = location.pathname === "/viewProfile";
  const isOwnProfile =
    isProfilePage && Boolean(ownId) && profileId === ownId;
  const isFeed = location.pathname === "/feed";
  const isChat = location.pathname === "/chat";
  const isProfileTabActive =
    isProfilePage && Boolean(ownId) && profileId === ownId;

  const [profileUser, setProfileUser] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (!isProfilePage || !profileId || profileId === "undefined") {
      setProfileUser(null);
      return;
    }

    let cancelled = false;
    apiFetch("/feed/getUser", {
      method: "POST",
      body: JSON.stringify(isOwnProfile ? {} : { id: profileId }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setProfileUser(data?.user || null);
      })
      .catch((err) => {
        console.log(err);
      });

    return () => {
      cancelled = true;
    };
  }, [isProfilePage, isOwnProfile, location.pathname, profileId]);

  const username = useMemo(
    () => getDisplayUsername(profileUser),
    [profileUser]
  );

  const goFeed = () => navigate("/feed");
  const goChat = () => navigate("/chat");
  const goOwnProfile = () => navigate(`/viewProfile?id=${ownId}`);

  return (
    <>
      <Box
        className={`navBar${isProfilePage ? " navBar--profile" : ""}${
          isFeed ? " navBar--feed" : ""
        }`}
        component="nav"
        aria-label="Main navigation"
      >
        <h1
          className={
            isProfilePage
              ? "navBarTitle navBarTitle--username"
              : "navBarTitle navBarTitle--brand"
          }
          onClick={isProfilePage ? undefined : goFeed}
        >
          {isProfilePage ? username || "…" : <i>PadPal</i>}
        </h1>
        <Box className="navBarOptions">
          <IconButton
            className={`navBarTab${isFeed ? " navBarTab--active" : ""}`}
            aria-label="Feed"
            aria-current={isFeed ? "page" : undefined}
            onClick={goFeed}
            size="large"
          >
            <GroupsIcon sx={iconSx} />
          </IconButton>

          <IconButton
            className={`navBarTab${isChat ? " navBarTab--active" : ""}`}
            aria-label="Chat"
            aria-current={isChat ? "page" : undefined}
            onClick={goChat}
            size="large"
          >
            <ChatBubbleIcon sx={iconSx} />
          </IconButton>

          <IconButton
            className={`navBarTab${isProfileTabActive ? " navBarTab--active" : ""}`}
            aria-label="Profile"
            aria-current={isProfileTabActive ? "page" : undefined}
            onClick={goOwnProfile}
            size="large"
          >
            <PersonIcon sx={iconSx} />
          </IconButton>

          {isOwnProfile && (
            <IconButton
              className="navBarSettingsButton"
              aria-label="Open settings"
              onClick={() => setSettingsOpen(true)}
              size="large"
            >
              <SettingsOutlinedIcon sx={iconSx} />
            </IconButton>
          )}
        </Box>
      </Box>

      {/* Mobile-only top strip: dock lives at the bottom on small screens */}
      {(isFeed || isProfilePage) && (
        <Box
          className={`pageTopBar${
            isProfilePage ? " pageTopBar--profile" : " pageTopBar--feed"
          }`}
        >
          <h1
            className={
              isProfilePage
                ? "navBarTitle navBarTitle--username"
                : "navBarTitle navBarTitle--brand"
            }
          >
            {isProfilePage ? username || "…" : <i>PadPal</i>}
          </h1>
          {isOwnProfile && (
            <IconButton
              className="navBarSettingsButton"
              aria-label="Open settings"
              onClick={() => setSettingsOpen(true)}
              size="large"
            >
              <SettingsOutlinedIcon sx={iconSx} />
            </IconButton>
          )}
        </Box>
      )}

      {isOwnProfile && (
        <ProfileSettings
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          user={profileUser}
          onUserUpdated={setProfileUser}
        />
      )}
    </>
  );
};

export default NavBar;
