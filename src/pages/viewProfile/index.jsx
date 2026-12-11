import React, { useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import UserCard from "../feed/components/UserCard";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIos";
import "./styles.css";
import { apiFetch } from "../../utils/apiFetch";
import { ViewProfileSkeleton } from "../../components/skeleton";

const ViewProfile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [user, setUser] = React.useState(null);
  const [images, setImages] = React.useState(null);
  const [users, setUsers] = React.useState({});

  const id = searchParams.get("id");
  const from = searchParams.get("from");
  const returnTo =
    location.state?.returnTo ||
    (from === "chat" && id ? `/chat?user=${id}` : null);

  useEffect(() => {
    if (id == "undefined" || !id) {
      navigate("/");
      return;
    }

    apiFetch("/feed/getUser", {
      method: "POST",
      body: JSON.stringify({ id }),
    })
      .then((response) => response.json())
      .then((data) => {
        const fetchedUser = data["user"];
        setUser(fetchedUser);
        setUsers({ [fetchedUser.email]: fetchedUser });
        setImages(data["images"]);
      })
      .catch((err) => {
        console.log(err);
      });
  }, [id, navigate]);

  const handleBack = () => {
    if (returnTo) {
      navigate(returnTo);
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/feed");
  };

  return (
    <div className="viewProfilePage">
      <Box className="viewProfilePage__inner">
        <Box className="viewProfilePage__chrome">
          <IconButton
            className="viewProfilePage__back"
            aria-label="Go back"
            onClick={handleBack}
            size="large"
          >
            <ArrowBackIosNewIcon sx={{ fontSize: "var(--icon-md)" }} />
          </IconButton>
          <h1 className="viewProfilePage__title">
            {user?.username || user?.name || "Profile"}
          </h1>
          <span className="viewProfilePage__chromeSpacer" aria-hidden />
        </Box>

        {user && images && (
          <Box className="viewProfilePage__card">
            <UserCard
              isRotated={null}
              user={user}
              users={users}
              setUsers={setUsers}
              match={null}
              setMatch={null}
              images={images}
              feedOrViewProfile={"view profile"}
            />
          </Box>
        )}
        {!user && <ViewProfileSkeleton />}
      </Box>
    </div>
  );
};

export default ViewProfile;
