import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import React, { useEffect, useLayoutEffect, useRef } from "react";
import "./styles.css";
import MuiDivider from "@mui/material/Divider";
import styled from "@mui/material/styles/styled";
import TextField from "@mui/material/TextField";
import SendIcon from "@mui/icons-material/Send";
import InputAdornment from "@mui/material/InputAdornment";
import Cookies from "js-cookie";
import posthog from "posthog-js";
import { apiFetch } from "../../../../utils/apiFetch";
import Settings from "./components/settings";
import Tooltip from "@mui/material/Tooltip";

const NEAR_BOTTOM_PX = 96;

const Divider = styled(MuiDivider)(({ theme }) => ({
  marginTop: "1rem",
  width: "100%",
  borderRadius: 2,
  border: "0.2px solid",
  borderColor: "divider",
  backgroundColor: "background.paper",
}));

const ChatRoom = ({ user, justSent, setJustSent }) => {
  const [currMessage, setCurrMessage] = React.useState("");
  const currDate = useRef(null);
  const messagesRef = useRef(null);
  const previousUserIdRef = useRef(null);
  const pinToBottomRef = useRef(true);
  const forceScrollRef = useRef(true);
  const preferSmoothScrollRef = useRef(false);
  const regExp = /[a-zA-Z]/g;

  // Render oldest → newest so the latest bubble sits above the composer.
  const messageEntries = Object.entries(user.SortedMessages || {}).sort(
    (a, b) => new Date(a[1]?.date).getTime() - new Date(b[1]?.date).getTime()
  );
  const messageCount = messageEntries.length;

  /**** Util functions -- mainly pertaining to date *****/

  const today = new Date();

  function isTodayOrYesterday(date) {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Check if the date is today
    if (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    ) {
      return "Today";
    }

    // Check if the date is yesterday
    if (
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear()
    ) {
      return "Yesterday";
    }

    return "Neither";
  }

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  function getDay(date) {
    const fullMonth = monthNames[date.getMonth()];
    const day = date.getDate().toString().padStart(2, "0"); // add leading zero if needed
    const year = date.getFullYear();

    const formattedDate = `${fullMonth} ${day}${
      today.getFullYear() !== year ? `, ${year}` : ""
    }`;
    return formattedDate;
  }

  function getFormattedTime(date) {
    const hours = date.getHours();
    const minutes = date.getMinutes();

    const ampm = hours >= 12 ? "PM" : "AM";
    const formattedHours = hours % 12 || 12; // 0 should be displayed as 12

    const formattedMinutes = minutes < 10 ? "0" + minutes : minutes;

    return `${formattedHours}:${formattedMinutes} ${ampm}`;
  }

  function isOverAnHourApart(date1, date2) {
    if (!date1 || !date2) return true;
    // Get the difference in milliseconds
    const diff = Math.abs(date1.getTime() - date2.getTime());

    // Convert milliseconds to hours
    const hoursDiff = diff / (1000 * 60 * 60);

    // Check if the difference is greater than 1 hour
    return hoursDiff > 1;
  }

  function isNearBottom(container) {
    if (!container) return true;
    return (
      container.scrollHeight - container.scrollTop - container.clientHeight <=
      NEAR_BOTTOM_PX
    );
  }

  function scrollMessagesToBottom(behavior = "auto") {
    const container = messagesRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    });
  }

  /*********************************************************/

  useEffect(() => {
    if (previousUserIdRef.current !== user.id) {
      previousUserIdRef.current = user.id;
      currDate.current = null;
      pinToBottomRef.current = true;
      forceScrollRef.current = true;
      preferSmoothScrollRef.current = false;
    }
  }, [user.id]);

  useLayoutEffect(() => {
    if (!forceScrollRef.current && !pinToBottomRef.current) {
      return;
    }

    // Instant jump when opening a thread; smooth push-up for new messages.
    const behavior =
      forceScrollRef.current && !preferSmoothScrollRef.current
        ? "auto"
        : "smooth";

    scrollMessagesToBottom(behavior);
    forceScrollRef.current = false;
    preferSmoothScrollRef.current = false;
    pinToBottomRef.current = true;
  }, [user.id, messageCount, justSent]);

  function handleMessagesScroll() {
    pinToBottomRef.current = isNearBottom(messagesRef.current);
  }

  function handleInput(e) {
    setCurrMessage(e.target.value);
  }

  function createAndAddMessage(message, outgoingOrIncoming, date) {
    let dateObj = null;

    if (!currDate.current || isOverAnHourApart(currDate.current, date)) {
      let dateDay = isTodayOrYesterday(date);
      if (dateDay === "Neither") {
        dateDay = getDay(date);
      }
      dateObj = (
        <Box className="date">
          <p>
            {dateDay} {getFormattedTime(date)}
          </p>
        </Box>
      );
      currDate.current = date;
    }

    return (
      <>
        {dateObj}
        <Tooltip
          title={date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })}
          placement={
            outgoingOrIncoming === "outgoing" ? "right-start" : "left-start"
          }
        >
          <Box
            className={`message ${outgoingOrIncoming} ${
              regExp.test(message) ? "" : "isEmpty"
            }`}
          >
            <p>{message}</p>
          </Box>
        </Tooltip>
      </>
    );
  }

  function sendMessage() {
    if (!currMessage.trim()) return;

    const today = new Date();
    apiFetch("/chat/sendMessage", {
      method: "POST",
      body: JSON.stringify({
        to: user.id,
        message: currMessage,
        date: today,
      }),
    })
      .then((response) => response.json())
      .then(() => {
        posthog.capture("chat_message_sent", {
          recipient_id: user.id,
          message_length: currMessage.length,
        });
        // Own sends always pin and animate the list up to the new bubble.
        pinToBottomRef.current = true;
        forceScrollRef.current = true;
        preferSmoothScrollRef.current = true;
        setJustSent(currMessage);
        setCurrMessage("");
      })
      .catch((err) => {
        console.log(err);
      });
  }

  return (
    <Box className="ChatRoomDiv">
      <Box className="ChatRoomHeader">
        <Box
          display={"flex"}
          sx={{ justifyContent: "center", alignItems: "center" }}
        >
          <img src={user.Pfp} />
          <br></br>
          <h1>{user.name}</h1>
        </Box>

        <Settings user={user} />
      </Box>
      <Divider></Divider>

      <Box
        className="messages"
        ref={messagesRef}
        onScroll={handleMessagesScroll}
      >
        {messageEntries.map(([key, value], entryIndex) => {
          const date = new Date(value["date"]);

          if (entryIndex === 0) {
            currDate.current = null;
          }

          return (
            <React.Fragment key={key}>
              {createAndAddMessage(
                value.message,
                Cookies.get("id") === value["from"] ? "outgoing" : "incoming",
                date
              )}
            </React.Fragment>
          );
        })}
        {justSent &&
          (messageCount === 0
            ? true
            : isOverAnHourApart(currDate.current, new Date())) && (
            <Box className="date">
              <p>Today {getFormattedTime(new Date())}</p>
            </Box>
          )}
        {justSent && (
          <Box
            className="message outgoing"
            sx={{
              backgroundColor: "var(--color-brand)",
            }}
          >
            <p>{justSent}</p>
          </Box>
        )}
      </Box>

      <Box className="messageInputBox">
        <TextField
          className="messageInput"
          id="outlined-basic"
          label="Message"
          value={currMessage}
          variant="outlined"
          onChange={handleInput}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          sx={{
            // Root class for the input field
            "& .MuiOutlinedInput-root": {
              color: "var(--color-text-on-dark)",
              fontFamily: "var(--font-ui)",
              fontSize: "var(--text-md)",
              fontWeight: 600,
              backgroundColor: "var(--color-bg-inverse)",
              borderRadius: "1rem",
              // Class for the border around the input field
              "& .MuiOutlinedInput-notchedOutline": {
                borderColor: "var(--color-border)",
                borderWidth: "1px",
              },
            },
            // Class for the label of the input field
            "& .MuiInputLabel-outlined": {
              color: "var(--color-text-on-dark)",
              fontFamily: "var(--font-ui)",
              fontWeight: 600,
            },
          }}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="Send message"
                    onClick={sendMessage}
                    sx={{ zIndex: 5, backgroundColor: "var(--color-brand)" }}
                  >
                    <SendIcon />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
    </Box>
  );
};

export default ChatRoom;
