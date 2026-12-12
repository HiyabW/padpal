import * as React from "react";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import { useNavigate } from "react-router-dom";
import posthog from "posthog-js";
import { apiFetch } from "../../../../../../utils/apiFetch";

export default function Settings({ user }) {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = React.useState(null);
  const open = Boolean(anchorEl);

  const [show, setShow] = React.useState(false);
  const handleCloseModal = () => setShow(false);
  const handleShowModal = () => {
    setAnchorEl(null);
    setShow(true);
  };

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  function unmatch() {
    apiFetch("/match/unmatch", {
      method: "POST",
      body: JSON.stringify({
        to: user.id,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        console.log(data);
        posthog.capture("user_unmatched", { unmatched_user_id: user.id });
      })
      .catch((err) => {
        console.log(err);
      });

    setShow(false);
    navigate("/chat", { replace: true });
  }

  const viewProfile = () => {
    handleClose();
    const chatUserId = String(user.id);
    navigate(`/viewProfile?id=${chatUserId}&from=chat`, {
      state: { returnTo: `/chat?user=${chatUserId}` },
    });
  };

  return (
    <div>
      <Dialog open={show} onClose={handleCloseModal} maxWidth="sm" fullWidth>
        <DialogTitle>Unmatch with {user.name}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to unmatch with {user.name}? This action
            cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            variant="outlined"
            sx={{ marginRight: "0.5rem" }}
            onClick={handleCloseModal}
          >
            Nevermind
          </Button>
          <Button variant="contained" disableElevation onClick={unmatch}>
            Yes
          </Button>
        </DialogActions>
      </Dialog>

      <IconButton
        color="inherit"
        id="basic-button"
        aria-label="Chat settings"
        aria-controls={open ? "basic-menu" : undefined}
        aria-haspopup="true"
        aria-expanded={open ? "true" : undefined}
        onClick={handleClick}
        size="large"
      >
        <MoreVertIcon sx={{ fontSize: "var(--icon-md)" }} />
      </IconButton>
      <Menu
        id="basic-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{
          "aria-labelledby": "basic-button",
        }}
      >
        <MenuItem onClick={viewProfile}>View Profile</MenuItem>
        <MenuItem onClick={handleShowModal}>Unmatch</MenuItem>
      </Menu>
    </div>
  );
}
