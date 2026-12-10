import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import MuiCard from "@mui/material/Card";
import styled from "@mui/material/styles/styled";
import { motion } from "framer-motion";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import SurveyOptionsPictures from "./components/surveyOptionsPictures";
import "./styles.css";
import SurveyOptionsDatePicker from "./components/surveyOptionsDatePicker";
import SurveyOptionsSlider from "./components/surveyOptionsSlider";
import SurveyOptionsCheckboxes from "./components/surveyOptionsCheckboxes";
import Box from "@mui/joy/Box";
import Grid from "@mui/material/Grid2";
import Divider from "@mui/material/Divider";
import type { ProfileImages, ProfileUser } from "../../types/profile";

const EditProfile = () => {
  const navigate = useNavigate();
  const { user: authUser, loading, isAuthenticated } = useAuth();
  const [user, setUser] = React.useState<ProfileUser | null>(null);
  const images = useRef<ProfileImages | null>(null);
  const [image1, setImage1] = React.useState<string | null>(null);
  const [image2, setImage2] = React.useState<string | null>(null);
  const [image3, setImage3] = React.useState<string | null>(null);
  const [expectedMoveOut, setExpectedMoveOut] = React.useState("");
  const [agePreferences, setAgePreferences] = React.useState<number[]>([18, 60]);
  const [budget, setBudgetPreferences] = React.useState<number[]>([0, 4000]);
  const [genderPreferences, setGenderPreferences] = React.useState<string[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const Card = styled(MuiCard)(({ theme }) => ({
    display: "flex",
    flexDirection: "column",
    alignSelf: "center",
    width: "100%",
    height: "auto",
    padding: theme.spacing(6),
    backgroundImage: "linear-gradient(#f2f4fc, #c1c4d1)",
    gap: theme.spacing(2),
    margin: "auto",
    boxShadow:
      "hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px",
    ...theme.applyStyles("dark", {
      boxShadow:
        "hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px",
    }),
  }));

  const updateUser = () => {
    setIsLoading(true);
    apiFetch("/auth/survey", {
      method: "POST",
      body: JSON.stringify({
        agePreferences: agePreferences,
        budget: budget,
        genderPreferences: genderPreferences,
        expectedMoveOut: expectedMoveOut,
      }),
    })
      .then((response) => response.json())
      .then(async function (data) {
        return await deletePreviousImages();
      })
      .catch((err) => {
        console.log(err);
      });
  };

  async function deletePreviousImages() {
    // Then POST all pictures (separate endpoint, separate fetch call)
    apiFetch("/images/deleteImages", {
      method: "POST",
      body: JSON.stringify({}),
    })
      .then((response) => response.json())
      .then((data) => {
        addImages();
      });
  }

  async function addImages() {
    const myImages: string[] = [];
    if (image1 !== null) {
      myImages.push(image1);
    }
    if (image2 !== null) {
      myImages.push(image2);
    }
    if (image3 !== null) {
      myImages.push(image3);
    }
    // Then POST all pictures (separate endpoint, separate fetch call)
    apiFetch("/images/addImages", {
      method: "POST",
      body: JSON.stringify({
        images: myImages,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        navigate(`/viewProfile?id=${authUser?.id}`, { replace: true });
      });
  }

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      navigate("/", { replace: true });
      return;
    }
    console.log("RERENDER");
    if (isAuthenticated) {
      // fetch data on currUser
      apiFetch("/feed/getUser", {
        method: "POST",
        body: JSON.stringify({}),
      })
        .then((response) => response.json())
        .then((data) => {
          const profileUser = data["user"] as ProfileUser;
          setUser(profileUser);
          images.current = data["images"] as ProfileImages;
          const imageList = images.current ?? [];
          if (imageList[0]?.image) {
            setImage1(imageList[0].image);
          }
          if (imageList[1]?.image) {
            setImage2(imageList[1].image);
          }
          if (imageList[2]?.image) {
            setImage3(imageList[2].image);
          }

          setExpectedMoveOut(String(profileUser.expectedMoveOut ?? ""));
          const ageRange = profileUser.agePreferences?.[0];
          if (ageRange) {
            setAgePreferences([ageRange.min, ageRange.max]);
          }
          const budgetRange = profileUser.budget?.[0];
          if (budgetRange) {
            setBudgetPreferences([budgetRange.min, budgetRange.max]);
          }
          setGenderPreferences(profileUser.genderPreferences ?? []);
          console.log(genderPreferences);

          setIsLoading(false)
        })
        .catch((err) => {
          console.log(err);
        });
    }
  }, [loading, isAuthenticated, navigate]);

  function getAge(birthdayStr: string | undefined) {
    if (!birthdayStr) return 0;
    const today = new Date();
    let birthday = new Date(birthdayStr);
    let age = today.getFullYear() - birthday.getFullYear();
    const monthDiff = today.getMonth() - birthday.getMonth();

    // If the birthday hasn't happened this year yet, subtract 1
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthday.getDate())
    ) {
      age--;
    }
    return age;
  }

  return (
    <div
      className="editProfile gradient-background"
      style={{ height: `${isLoading ? "100%" : ""}` }}
    >
      {isAuthenticated && user && images && !isLoading && (
        <Card className="userFeedCardDiv">
          <div className="userInfo">
            <h1>
              {user.name}, {getAge(user.age as string | undefined)}, {user.gender}
            </h1>
            <br></br>
            <div className="pictures" style={{ height: "100%" }}>
              <SurveyOptionsPictures
                images={images}
                image1={image1}
                setImage1={setImage1}
                image2={image2}
                setImage2={setImage2}
                image3={image3}
                setImage3={setImage3}
              />
            </div>

            <Divider sx={{ marginTop: "3rem", marginBottom: "3rem" }}>
              <p style={{ color: "grey", fontWeight: "2rem" }}>Preferences</p>
            </Divider>

            <Box className="userProfileContents">
              <Grid container spacing={4} sx={{ marginBottom: "2rem" }}>
                <Grid className="label verticallyAligned" size={3}>
                  Expected Move Out Date:
                </Grid>
                <Grid size={9} className="verticallyAligned">
                  <SurveyOptionsDatePicker
                    expectedMoveOut={expectedMoveOut}
                    setExpectedMoveOut={setExpectedMoveOut}
                    sx={{ width: "100%" }}
                  />
                </Grid>
              </Grid>

              <Grid container spacing={4} sx={{ marginBottom: "2rem" }}>
                <Grid className="label verticallyAligned" size={3}>
                  Age Range:
                </Grid>
                <Grid size={9} className="verticallyAligned">
                  <SurveyOptionsSlider
                    agePreferences={agePreferences}
                    setAgePreferences={setAgePreferences}
                    defaultMin={agePreferences[0]}
                    defaultMax={agePreferences[1]}
                    defaultRange={[18, 60]}
                  />
                </Grid>
              </Grid>

              <Grid container spacing={4} sx={{ marginBottom: "2rem" }}>
                <Grid className="label verticallyAligned" size={3}>
                  Budget:
                </Grid>
                <Grid size={9} className="verticallyAligned">
                  <SurveyOptionsSlider
                    agePreferences={budget}
                    setAgePreferences={setBudgetPreferences}
                    defaultMin={budget[0]}
                    defaultMax={budget[1]}
                    defaultRange={[0, 4000]}
                  />
                </Grid>
              </Grid>

              {/* <Grid container spacing={4} sx={{ marginBottom: "2rem" }}>
                <Grid className="label verticallyAligned" size={3}>
                  Gender Preference:
                </Grid>
                <Grid size={9} className="verticallyAligned">
                  <SurveyOptionsCheckboxes
                    genderPreferences={genderPreferences}
                    currSelectedElement={currSelectedElement}
                    setCurrSelectedElement={setCurrSelectedElement}
                    currSelectedAnswer={genderPreferences}
                    setCurrSelectedAnswer={setGenderPreferences}
                    options={[
                      {
                        name: "Men",
                      },
                      {
                        name: "Women",
                      },
                      {
                        name: "Non binary",
                      },
                    ]}
                  />
                </Grid>
              </Grid> */}
            </Box>
            <Button
              sx={{ width: "10rem", float: "right" }}
              variant="contained"
              disableElevation
              onClick={updateUser}
            >
              Save
            </Button>
          </div>
        </Card>
      )}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          style={{
            textAlign: "center",
            width: "100%",
            height: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div>
            <CircularProgress
              size="10rem"
              style={{ color: "white", marginBottom: "2rem" }}
              sx={{
                "--CircularProgress-thickness": "24px",
              }}
            />
          </div>
        </motion.div>
      )}
      {!loading && !isAuthenticated && (
        <div className="centeredDiv">Session expired, please log back in.</div>
      )}
    </div>
  );
};

export default EditProfile;
