import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import UserCard from "../feed/components/UserCard";
import Box from "@mui/material/Box";
import Cookies from 'js-cookie'
import './styles.css'
import { apiFetch } from "../../utils/apiFetch";
import { ViewProfileSkeleton } from "../../components/skeleton";

const ViewProfile = () => {
  const [searchParams] = useSearchParams();
  const [user, setUser] = React.useState(null);
  const [images, setImages] = React.useState(null);
  const [users, setUsers] = React.useState({});

  const id = searchParams.get("id");

  useEffect(() => {
    if (id=="undefined") {
      window.location = "/"
    }
    else {

      console.log(id)
      // fetch data on currUser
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
    }
  }, []);


  return (
    <div className="feed gradient-background">
      <>
        {user && (
          <Box className="centeredDiv" sx={{ color: 'black', flexDirection: 'column' }}>
            <UserCard
              isRotated={null}
              user={user}
              users={users}
              setUsers={setUsers}
              match={null}
              setMatch={null}
              images={images}
              feedOrViewProfile={'view profile'}
            />
          </Box>
        )}
        {!user && <ViewProfileSkeleton />}
      </>
    </div>
  );
};

export default ViewProfile;
