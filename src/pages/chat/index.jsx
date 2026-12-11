import "./styles.css";
import React, { useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import ChatPreview from "./components/chatPreview";
import ChatRoom from "./components/chatRoom";
import Cookies from "js-cookie";
import { apiFetch } from "../../utils/apiFetch";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid2";
import IconButton from "@mui/material/IconButton";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIos";
import { ChatSkeleton } from "../../components/skeleton";

function findThreadKey(messages, userId) {
  if (!messages || userId == null || userId === false) return null;
  const match = Object.entries(messages).find(
    ([key, thread]) =>
      String(key) === String(userId) || String(thread?.id) === String(userId)
  );
  return match ? match[0] : null;
}

const Chat = () => {
  const isLoggedIn = Cookies.get("isLoggedIn");
  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkUserId = searchParams.get("user");
  const [selectedUser, setSelectedUser] = React.useState(false);
  const [data, setData] = React.useState(null);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [justSent, setJustSent] = React.useState(null);
  const [currViewMobile, setCurrViewMobile] = React.useState("ChatPreview");
  const deepLinkAppliedRef = useRef(false);

  const fetchData = async () => {
    try {
      apiFetch("/chat/getChats", {
        method: "POST",
        body: JSON.stringify({ id: Cookies.get("id") }),
      })
        .then((response) => response.json())
        .then((data) => {
          setData(data);
          setIsLoaded(true);
          setJustSent(null);
        })
        .catch((err) => {
          console.log(err);
        });
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    fetchData(); // Initial fetch
    const intervalId = setInterval(fetchData, 3000); // Fetch every 5 seconds
    return () => clearInterval(intervalId); // Cleanup on unmount
  }, []);

  useEffect(() => {
    deepLinkAppliedRef.current = false;
  }, [deepLinkUserId]);

  useEffect(() => {
    if (!data?.Messages || !deepLinkUserId || deepLinkAppliedRef.current) {
      return;
    }

    const key = findThreadKey(data.Messages, deepLinkUserId);
    if (!key) return;

    deepLinkAppliedRef.current = true;
    setSelectedUser(key);
    setCurrViewMobile("ChatRoomGrid");
  }, [data, deepLinkUserId]);

  const openThread = useCallback(
    (userId) => {
      const key =
        findThreadKey(data?.Messages, userId) ||
        (userId != null ? String(userId) : null);
      if (!key) return;

      setSelectedUser(key);
      setCurrViewMobile("ChatRoomGrid");
      setSearchParams({ user: key }, { replace: true });
    },
    [data?.Messages, setSearchParams]
  );

  const backToChatList = useCallback(() => {
    setCurrViewMobile("ChatPreview");
    setSelectedUser(false);
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  return (
    <div className="Chat gradient-background2">
      <Grid container className="Chat Chatdiv">
        {!isLoaded && isLoggedIn && <ChatSkeleton />}

        {isLoaded && isLoggedIn && (
          <>
            <Grid
              size={4}
              className={`ChatListGrid ${
                currViewMobile === "ChatPreview"
                  ? "currViewMobile"
                  : "notCurrViewMobile"
              }`}
              sx={{ border: 1 }}
              spacing={2}
            >
              <Box className="ChatList">
                {Object.entries(data["Messages"]).map(([key]) => (
                  <ChatPreview
                    key={key}
                    userId={key}
                    user={data["Messages"][key]}
                    justSent={justSent}
                    selectedUser={data["Messages"][selectedUser]}
                    openThread={openThread}
                  />
                ))}
              </Box>
            </Grid>
            <Grid
              size={8}
              className={`ChatRoomGrid ${
                currViewMobile === "ChatRoomGrid"
                  ? "currViewMobile"
                  : "notCurrViewMobile"
              }`}
              sx={{ height: "100%" }}
            >
              <Box className="ChatRoom">
                {selectedUser && data["Messages"][selectedUser] && (
                  <>
                    <IconButton
                      onClick={backToChatList}
                      id="chatBackIcon"
                      aria-label="Back to chat list"
                      size="large"
                    >
                      <ArrowBackIosNewIcon
                        sx={{ fontSize: "var(--icon-md)" }}
                      />
                    </IconButton>
                    <ChatRoom
                      user={data["Messages"][selectedUser]}
                      justSent={justSent}
                      setJustSent={setJustSent}
                    />
                  </>
                )}
                {!selectedUser && Object.keys(data["Messages"]).length > 0 && (
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      height: "100%",
                    }}
                  >
                    Select a chat
                  </Box>
                )}
                {!selectedUser && Object.keys(data["Messages"]).length === 0 && (
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      height: "100%",
                    }}
                  >
                    <p>No chats yet, try matching with someone first!</p>
                  </Box>
                )}
              </Box>
            </Grid>
          </>
        )}
        {!isLoggedIn && (
          <div className="centeredDiv">
            <p>Session expired, please log back in.</p>
          </div>
        )}
      </Grid>
    </div>
  );
};

export default Chat;
