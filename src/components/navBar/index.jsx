import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import ChatBubbleIcon from "@mui/icons-material/ChatBubble";
import PersonIcon from "@mui/icons-material/Person";
import GroupsIcon from "@mui/icons-material/Groups";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import React, { useEffect, useMemo, useState } from "react";
import "./styles.css";
import Cookies from "js-cookie";
import { useLocation, useSearchParams } from "react-router-dom";
import { apiFetch } from "../../utils/apiFetch";
import ProfileSettings from "../profileSettings";

function redirectToFeed() {
  window.location = "/feed";
}

function redirectToViewProfile() {
  window.location = `/viewProfile?id=${Cookies.get("id")}`;
}

function redirectToChat() {
  window.location = "/chat";
}

function logout() {
  Cookies.remove("id");
  Cookies.remove("isLoggedIn");
  window.location = "/";
}

function getDisplayUsername(user) {
  if (!user) return "";
  return user.username || user.name || user.email?.split("@")[0] || "profile";
}

const NavBar = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const chatOrFeedButton = location.pathname === "/chat" ? "feed" : "chat";
  const profileId = searchParams.get("id");
  const ownId = Cookies.get("id");
  const isProfilePage = location.pathname === "/viewProfile";
  const isOwnProfile =
    isProfilePage && Boolean(ownId) && profileId === ownId;
  const isFeed = location.pathname === "/feed";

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

  return (
    <>
      <Box
        className={`navBar${isProfilePage ? " navBar--profile" : ""}${
          isFeed ? " navBar--feed" : ""
        }`}
      >
        <h1
          className={
            isProfilePage
              ? "navBarTitle navBarTitle--username"
              : "navBarTitle navBarTitle--brand"
          }
          onClick={isProfilePage ? undefined : redirectToFeed}
        >
          {isProfilePage ? username || "…" : <i>PadPal</i>}
        </h1>
        <Box className="navBarOptions">
          {chatOrFeedButton === "chat" && (
            <Box display={"flex"} marginLeft={"1rem"} onClick={redirectToChat}>
              <Tooltip title="Chat">
                <ChatBubbleIcon sx={{ marginTop: "0.1rem" }} />
              </Tooltip>
            </Box>
          )}

          {chatOrFeedButton !== "chat" && (
            <Box display={"flex"} marginLeft={"1rem"} onClick={redirectToFeed}>
              <Tooltip title="Feed">
                <GroupsIcon />
              </Tooltip>
            </Box>
          )}

          {!isOwnProfile && (
            <Box
              display={"flex"}
              marginLeft={"2rem"}
              onClick={redirectToViewProfile}
            >
              <Tooltip title="View Profile">
                <PersonIcon />
              </Tooltip>
            </Box>
          )}

          {isOwnProfile ? (
            <Tooltip title="Settings">
              <IconButton
                className="navBarSettingsButton"
                aria-label="Open settings"
                onClick={() => setSettingsOpen(true)}
                size="large"
              >
                <SettingsOutlinedIcon />
              </IconButton>
            </Tooltip>
          ) : (
            <Box display={"flex"} marginLeft={"2rem"} onClick={logout}>
              <Tooltip title="Logout">
                <LogoutIcon />
              </Tooltip>
            </Box>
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
              <SettingsOutlinedIcon />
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
