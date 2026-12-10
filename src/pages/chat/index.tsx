import { useNavigate } from "react-router-dom";
import "./styles.css";
import React, { useCallback, useEffect, useRef } from "react";
import ChatPreview from "./components/chatPreview";
import ChatRoom from "./components/chatRoom";
import { apiFetch } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import {
  clearChatSocketHandlers,
  setChatSocketHandlers,
} from "../../api/socket";
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid2";
import { motion } from "framer-motion";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIos";
import type { ChatMessage, ChatThread, ChatsResponse } from "../../types/chat";

const CHAT_MESSAGE_LIMIT = 25;

function findPartnerId(message: ChatMessage, myId: string | undefined) {
  return String(message.from) === String(myId)
    ? String(message.to)
    : String(message.from);
}

function prependOlderMessagesToData(
  prevData: ChatsResponse | null,
  partnerId: string,
  olderMessages: ChatMessage[],
  hasMore: boolean
): ChatsResponse | null {
  if (!prevData?.messages) return prevData;

  const chatKey =
    prevData.messages[partnerId] != null
      ? partnerId
      : Object.keys(prevData.messages).find(
          (key) => String(prevData.messages![key].id) === String(partnerId)
        );

  if (!chatKey) return prevData;

  const chat = prevData.messages[chatKey];
  const existing = Array.isArray(chat.sortedMessages)
    ? chat.sortedMessages
    : Object.values(chat.sortedMessages || {});
  const existingIds = new Set(existing.map((entry) => String(entry._id)));
  const uniqueOlder = olderMessages.filter(
    (entry) => !existingIds.has(String(entry._id))
  );

  if (uniqueOlder.length === 0 && chat.hasMore === hasMore) {
    return prevData;
  }

  return {
    ...prevData,
    messages: {
      ...prevData.messages,
      [chatKey]: {
        ...chat,
        sortedMessages: [...existing, ...uniqueOlder],
        hasMore,
      },
    },
  };
}

function appendMessageToData(
  prevData: ChatsResponse | null,
  message: ChatMessage,
  myId: string | undefined
): ChatsResponse | null {
  if (!prevData?.messages) return prevData;

  const partnerId = findPartnerId(message, myId);
  const chat =
    prevData.messages[partnerId] ||
    Object.values(prevData.messages).find(
      (entry) => String((entry as ChatThread).id) === partnerId
    );

  if (!chat) return prevData;

  const chatKey =
    prevData.messages[partnerId] != null
      ? partnerId
      : Object.keys(prevData.messages).find(
          (key) => String(prevData.messages![key].id) === partnerId
        );

  if (!chatKey) return prevData;

  const existing = Array.isArray(chat.sortedMessages)
    ? chat.sortedMessages
    : Object.values(chat.sortedMessages || {});
  if (existing.some((entry) => String(entry._id) === String(message._id))) {
    return prevData;
  }

  return {
    ...prevData,
    messages: {
      ...prevData.messages,
      [chatKey]: {
        ...chat,
        sortedMessages: [message, ...existing],
      },
    },
  };
}

const Chat = () => {
  const navigate = useNavigate();
  const { user, loading, isAuthenticated } = useAuth();
  const myId = user?.id;
  const [selectedUser, setSelectedUser] = React.useState<string | false>(false);
  const [data, setData] = React.useState<ChatsResponse | null>(null);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [justSent, setJustSent] = React.useState<string | null>(null);
  const [currViewMobile, setCurrViewMobile] = React.useState("ChatPreview");

  const fetchData = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const response = await apiFetch("/chat/getChats", {
        method: "POST",
        body: JSON.stringify({ limit: CHAT_MESSAGE_LIMIT }),
      });
      const nextData = (await response.json()) as ChatsResponse;
      console.log("[Chat] /chat/getChats response:", JSON.stringify(nextData, null, 2));
      setData(nextData);
      setIsLoaded(true);
    } catch (err) {
      console.error("[Chat] fetchData error:", err);
      setIsLoaded(true);
    }
  }, [isAuthenticated]);

  const handleIncomingMessage = useCallback(
    (message: ChatMessage) => {
      setData((prev) => appendMessageToData(prev, message, myId));
      setJustSent(null);
    },
    [myId]
  );

  const handleOutgoingMessage = useCallback(
    (message: ChatMessage) => {
      setData((prev) => appendMessageToData(prev, message, myId));
      setJustSent(null);
    },
    [myId]
  );

  const handleOlderMessagesLoaded = useCallback(
    (partnerId: string, olderMessages: ChatMessage[], hasMore: boolean) => {
      setData((prev) =>
        prependOlderMessagesToData(prev, partnerId, olderMessages, hasMore)
      );
    },
    []
  );

  const handleMatchCreated = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const socketHandlersRef = useRef({
    handleIncomingMessage,
    handleMatchCreated,
  });

  socketHandlersRef.current = {
    handleIncomingMessage,
    handleMatchCreated,
  };

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      navigate("/", { replace: true });
      return;
    }
    fetchData();
  }, [loading, isAuthenticated, fetchData, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;

    setChatSocketHandlers({
      onNewMessage: (message) =>
        socketHandlersRef.current.handleIncomingMessage(message as ChatMessage),
      onMatchCreated: () => socketHandlersRef.current.handleMatchCreated(),
    });

    return () => clearChatSocketHandlers();
  }, [isAuthenticated]);

  const messages = data?.messages;

  return (
    <div className="Chat gradient-background2">
    <Grid container className="Chat Chatdiv">
      {!isLoaded && isAuthenticated && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          style={{
            textAlign: "center",
            width: "100%",
            height: "100%",
            alignItems: "center",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div style={{ display: "block" }}>
            <CircularProgress
              size="10rem"
              style={{ color: "white", marginBottom: "2rem" }}
              sx={{
                "--CircularProgress-thickness": "24px",
              }}
            />
            <h1>Gathering Chats...</h1>
          </div>
        </motion.div>
      )}

      {isLoaded && isAuthenticated && messages && (
        <>
          <Grid size={4} className={`ChatListGrid ${currViewMobile === "ChatPreview" ? 'currViewMobile' : 'notCurrViewMobile'}`} sx={{ border: 1 }} spacing={2}>
            <Box className="ChatList">
              {Object.entries(messages).map(([key]) => (
                <ChatPreview
                  key={key}
                  userId={key}
                  user={messages[key]}
                  justSent={justSent}
                  selectedUser={selectedUser ? messages[selectedUser] : undefined}
                  setSelectedUser={setSelectedUser}
                  setCurrViewMobile={setCurrViewMobile}
                />
              ))}
            </Box>
          </Grid>
          <Grid size={8} className={`ChatRoomGrid ${currViewMobile === "ChatRoomGrid" ? 'currViewMobile' : 'notCurrViewMobile'}`} sx={{ height: "100%" }}>
            <Box className="ChatRoom">
              {selectedUser && messages[selectedUser] && (
                <>
                  <ArrowBackIosNewIcon
                    onClick={() => setCurrViewMobile("ChatPreview")}
                    id={`chatBackIcon`}
                    fontSize="large" />
                  <ChatRoom
                    user={messages[selectedUser]}
                    justSent={justSent}
                    setJustSent={setJustSent}
                    onMessageSent={handleOutgoingMessage}
                    onOlderMessagesLoaded={handleOlderMessagesLoaded}
                    messageLimit={CHAT_MESSAGE_LIMIT} />
                </>
              )}
              {!selectedUser && Object.keys(messages).length > 0 && (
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
              {!selectedUser && Object.keys(messages).length === 0 && (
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
      {!loading && !isAuthenticated && <div className="centeredDiv"><p>Session expired, please log back in.</p></div>}
    </Grid>
    </div>
  );
};

export default Chat;