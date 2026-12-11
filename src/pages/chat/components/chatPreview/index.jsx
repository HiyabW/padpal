import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import React from "react";
import "./styles.css";
import Grid from "@mui/material/Grid2";

const ChatPreview = ({
  userId,
  user,
  selectedUser,
  justSent,
  openThread,
}) => {
  const handleClick = () => {
    openThread(user?.id ?? userId);
  };

  return (
    <Box className="ChatPreview" onClick={handleClick}>
      <Stack direction="column">
        <Grid container spacing={4}>
          <Grid size={3}>
            <img src={user?.Pfp} alt="" />
          </Grid>
          <Grid size={9}>
            <Stack direction="column">
              <Box className="userNameAndDate">
                <h1>{user?.name}</h1>
              </Box>
              <Box className="recentMessageBox">
                <p>
                  {justSent && selectedUser?.id === user.id ? (
                    justSent
                  ) : user?.SortedMessages?.length > 0 ? (
                    user?.SortedMessages[0].message
                  ) : (
                    <b>
                      <i>Start new chat!</i>
                    </b>
                  )}
                </p>
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </Stack>
    </Box>
  );
};

export default ChatPreview;
