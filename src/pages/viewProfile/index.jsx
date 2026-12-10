import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import UserCard from "../feed/components/UserCard";
import Box from "@mui/material/Box";
import "./styles.css";
import { apiFetch } from "../../utils/apiFetch";
import { ViewProfileSkeleton } from "../../components/skeleton";

const ViewProfile = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = React.useState(null);
  const [images, setImages] = React.useState(null);
  const [users, setUsers] = React.useState({});

  const id = searchParams.get("id");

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

  return (
    <div className="viewProfilePage">
      <Box className="viewProfilePage__inner">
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
