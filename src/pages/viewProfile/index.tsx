import React, { useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import UserCard from "../feed/components/UserCard";
import Box from "@mui/material/Box";
import './styles.css'
import { apiFetch } from "../../api/client";
import { ViewProfileSkeleton } from "../../components/skeleton";
import type { FeedImageEntry, FeedUser, FeedUsersMap } from "../../types/feed";

const ViewProfile = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = React.useState<FeedUser | null>(null);
  const [images, setImages] = React.useState<FeedImageEntry[]>([]);
  const [users, setUsers] = React.useState<FeedUsersMap>({});

  const id = searchParams.get("id");

  useEffect(() => {
    if (id === "undefined" || !id) {
      navigate("/", { replace: true });
      return;
    }

    console.log(id);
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


  return (
    <div className="feed gradient-background">
      <>
        {user && (
          <Box className="centeredDiv" sx={{ color: 'black', flexDirection: 'column' }}>
            <UserCard
              user={user}
              users={users}
              setUsers={setUsers}
              images={images}
              feedOrViewProfile="view profile"
            />
          </Box>
        )}
        {!user && <ViewProfileSkeleton />}
      </>
    </div>
  );
};

export default ViewProfile;
