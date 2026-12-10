import Box from "@mui/material/Box";
import React from "react";
import Stack from "react-bootstrap/Stack";
import "./styles.css";
import Grid from "@mui/material/Grid2";
import type { ChatThread } from "../../../../types/chat";

type ChatPreviewProps = {
  userId: string;
  user: ChatThread;
  selectedUser?: ChatThread;
  justSent: string | null;
  setSelectedUser: React.Dispatch<React.SetStateAction<string | false>>;
  setCurrViewMobile: React.Dispatch<React.SetStateAction<string>>;
};

const ChatPreview = ({
  user,
  selectedUser,
  justSent,
  setSelectedUser,
  setCurrViewMobile,
}: ChatPreviewProps) => {
  const handleClick = () => {
    setSelectedUser(String(user.id));
    setCurrViewMobile("ChatRoomGrid");
  };

  const sortedMessages = Array.isArray(user.sortedMessages)
    ? user.sortedMessages
    : Object.values(user.sortedMessages || {});
  const latestMessage = sortedMessages[0]?.message;

  return (
    <Box className="ChatPreview" onClick={handleClick}>
      <Stack direction={"column" as "vertical"}>
        <Grid container spacing={4}>
          <Grid size={3}>
            <img src={user?.pfp} alt={user?.name ? `${user.name} profile photo` : ""} />
          </Grid>
          <Grid size={9}>
            <Stack direction={"column" as "vertical"}>
                <Box className="userNameAndDate">
                    <h1>{user?.name}</h1>
                </Box>
                <Box className="recentMessageBox">
                    <p>{(justSent && selectedUser?.id === user.id) ? justSent : sortedMessages.length > 0 ? String(latestMessage ?? "") : <b><i>Start new chat!</i></b>}</p>
                </Box>
            </Stack>
          </Grid>
        </Grid>
      </Stack>
    </Box>
  );
};

export default ChatPreview;