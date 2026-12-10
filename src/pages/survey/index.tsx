import React from "react";
import { useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import "./styles.css";
import Cookies from "js-cookie";
import { apiFetch } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import SurveyOptionsButtons from "./components/surveyOptionsButtons";
import { surveyQuestions } from "./questions";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid2";
import SurveyOptionsCheckboxes from "./components/surveyOptionsCheckboxes";
import { motion } from "framer-motion";
import SurveyOptionsText from "./components/surveyOptionsText";
import SurveyOptionsSelect from "./components/surveyOptionsSelect";
import SurveyOptionsSlider from "./components/surveyOptionsSlider";
import SurveyOptionsDatePicker from "./components/surveyOptionsDatePicker";
import LinearProgress from "@mui/joy/LinearProgress";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import MuiCard from "@mui/material/Card";
import styled from "@mui/material/styles/styled";
import MuiDivider from "@mui/material/Divider";
import Typography from "@mui/joy/Typography";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import SurveyHelp from "./components/surveyHelp";
import SurveyOptionsPictures from "./components/surveyOptionsPictures";
import SurveyFacialVerification from "./components/surveyFacialVerification";
import { compareFaces } from "./components/surveyFacialVerification/compareFaces";
import { Player, type Player as LordiconPlayer } from '@lordicon/react';
import questionnaireIcon from "../../assets/animatedIcons/questionnaire.json";
import type {
  SurveyAnswerValue,
  SurveyAnswers,
  SurveyQuestion,
  SliderRangeAnswer,
} from "../../types/survey";

const Card = styled(MuiCard)(({ theme }) => ({
  display: "flex",
  overflow: "scroll",
  borderRadius: "3rem",
  flexDirection: "column",
  alignSelf: "center",
  maxWidth: "70%",
  minHeight: "20rem",
  padding: "6vw",
  gap: theme.spacing(2),
  margin: "auto",
  boxShadow:
    "hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px",
  ...theme.applyStyles("dark", {
    boxShadow:
      "hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px",
  }),
}));

const Divider = styled(MuiDivider)(({ theme }) => ({
  marginTop: "1.5rem",
  width: "100%",
  borderRadius: 2,
  border: "0.2px solid",
  borderColor: "divider",
  backgroundColor: "background.paper",
}));

const EMPTY_PICTURE_SLOTS = [null, null, null];

const emptyAnswerForQuestion = (q: SurveyQuestion | undefined): SurveyAnswerValue => {
  if (q?.type === "pictures") {
    return [...EMPTY_PICTURE_SLOTS];
  }
  if (q?.type === "text" || q?.type === "buttons") {
    return "";
  }
  if (q?.type === "datePicker") {
    return null;
  }
  return [];
};

const restoreAnswerForQuestion = (
  q: SurveyQuestion | undefined,
  answers: SurveyAnswers
): SurveyAnswerValue => {
  if (!q?.label) {
    return emptyAnswerForQuestion(q);
  }

  const saved = answers[q.label];
  if (saved == null) {
    return emptyAnswerForQuestion(q);
  }

  if (q.type === "pictures") {
    if (!Array.isArray(saved)) {
      return [...EMPTY_PICTURE_SLOTS];
    }
    return [
      (typeof saved[0] === "string" ? saved[0] : null),
      (typeof saved[1] === "string" ? saved[1] : null),
      (typeof saved[2] === "string" ? saved[2] : null),
    ];
  }

  if (q.type === "text" || q?.type === "buttons" || q?.type === "datePicker") {
    return saved;
  }

  if (Array.isArray(saved)) {
    return saved as SurveyAnswerValue;
  }

  return saved;
};

const hasSurveyAnswer = (
  question: SurveyQuestion | undefined,
  answer: SurveyAnswerValue
) => {
  if (question?.type === "pictures") {
    return Array.isArray(answer) && answer.some(Boolean);
  }

  if (Array.isArray(answer)) {
    return answer.length > 0;
  }

  return answer != null && answer !== "";
};

const Survey = () => {
  const navigate = useNavigate();
  const { user, loading, isAuthenticated } = useAuth();
  let [index, setIndex] = useState(-1);
  let [question, setQuestion] = useState<SurveyQuestion | undefined>(
    surveyQuestions[index]
  );
  let [currSelectedElement, setCurrSelectedElement] = useState<HTMLElement | null>(null);
  let [currSelectedAnswer, setCurrSelectedAnswer] = useState<SurveyAnswerValue>([]);
  let [userAnswers, setUserAnswers] = useState<SurveyAnswers>({});
  let [error, setError] = useState<string | null>(null);
  let [progress, setProgress] = useState(0);
  const [openHelpIcon, setOpenHelpIcon] = React.useState(false);
  const [realTimePhoto, setRealTimePhoto] = React.useState<string | null>(null);
  const [identificationPhoto, setIdentificationPhoto] = React.useState<string | null>(null);
  const [facialVerificationLoading, setFacialVerificationLoading] =
    React.useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  const playerRefQuestionnaireIcon = useRef<LordiconPlayer | null>(null);
  useEffect(() => {
    playerRefQuestionnaireIcon.current?.playFromBeginning();
  }, []);

  if (!loading && !isAuthenticated) {
    return null;
  }

  const handleClickOpen = () => {
    setOpenHelpIcon(true);
  };

  const handleClose = () => {
    setOpenHelpIcon(false);
  };

  const back = () => {
    const updatedAnswers = { ...userAnswers };
    if (question?.label) {
      updatedAnswers[question.label] = currSelectedAnswer;
    }
    setUserAnswers(updatedAnswers);

    setCurrSelectedElement(null);
    setProgress((progress -= 6.4));
    setError(null);

    const newIndex = index - 1;
    const prevQuestion = surveyQuestions[newIndex];
    setIndex(newIndex);
    setQuestion(prevQuestion);
    setCurrSelectedAnswer(restoreAnswerForQuestion(prevQuestion, updatedAnswers));
  };

  const next = async () => {
    let addedUserAnswers: SurveyAnswers = userAnswers;
    if (index === -1) {
      const newIndex = 0;
      const firstQuestion = surveyQuestions[newIndex];
      setIndex(newIndex);
      setQuestion(firstQuestion);
      setCurrSelectedAnswer(restoreAnswerForQuestion(firstQuestion, userAnswers));
      return;
    }
    if (!question) {
      return;
    }
    if (
      !hasSurveyAnswer(question, currSelectedAnswer) &&
      question.type !== "facialVerification"
    ) {
      setError("Please answer the following question before continuing");
      return;
    }
    ////////////////////// VALIDATIONS //////////////////////
    if (
      question?.label === "email" &&
      typeof currSelectedAnswer === "string" &&
      currSelectedAnswer.indexOf("@") === -1
    ) {
      setError("Please provide a valid email");
      return;
    }
    if (
      question?.label === "phone" &&
      typeof currSelectedAnswer === "string" &&
      currSelectedAnswer.length < 10
    ) {
      setError("Please provide a valid phone number");
      return;
    }
    if (
      question?.label === "password" &&
      typeof currSelectedAnswer === "string" &&
      currSelectedAnswer.length < 8
    ) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (
      question?.label === "bio" &&
      typeof currSelectedAnswer === "string" &&
      currSelectedAnswer.length > 176
    ) {
      setError(
        `Your current bio is ${currSelectedAnswer?.length} characters. Please shorten it to be under 176.`
      );
      return;
    }
    if (question?.type === "facialVerification") {
      const resultOfFacialVerification = await compareFaces(
        realTimePhoto,
        identificationPhoto,
        setFacialVerificationLoading
      );
      if (resultOfFacialVerification === 0) {
        setError(`Please upload both photos before continuing.`);
        return;
      } else if (resultOfFacialVerification === 1) {
        setError(
          `Facial verification failed. Either take you live picture in better lighting or use a better identification photo`
        );
        return;
      }
      else if (resultOfFacialVerification === -1) {
        setError(
          `Face not identified in one or more photos you've uploaded. Please retake/select a different photo.`
        );
        return;
      }
    }
    /////////////////////////////////////////////////////////
    /* First save answer */
    addedUserAnswers = { ...userAnswers };
    addedUserAnswers[`${question?.label}`] = currSelectedAnswer;
    setUserAnswers(addedUserAnswers);

    /* ... Then reset current answer choices and update progress bar */
    setCurrSelectedElement(null);
    setCurrSelectedAnswer([]);
    setProgress((progress += 6.4));
    setError(null);

    /* if survey is over, cue loading div. else, keep going */
    if (index === surveyQuestions.length - 1) {
      setProgress(100);
      // before doing anything, make sure user is signed in or else POST will fail
      if (!user?.id) {
        alert("Session expired, please log back in.");
        navigate("/", { replace: true });
        return;
      }
      console.log("FINAL USER ANSWER VALUES: ", addedUserAnswers);
      const formData = new FormData();
      const picturesPayload = addedUserAnswers["pictures"];
      if (picturesPayload) {
        formData.append("file", picturesPayload as unknown as Blob);
      }

      const budgetValue = addedUserAnswers["budget"];
      const budgetPayload = Array.isArray(budgetValue)
        ? (budgetValue[0] as SliderRangeAnswer | undefined)
        : undefined;

      // POST new user into db!
      apiFetch("/auth/survey", {
        method: "POST",
        body: JSON.stringify({
          age: addedUserAnswers["age"],
          agePreferences: addedUserAnswers["agePreferences"],
          budget: budgetPayload,
          city: addedUserAnswers["city"],
          cleanlinessPreferences: `${addedUserAnswers["cleanlinessPreferences"]}`,
          gender: `${addedUserAnswers["gender"]}`,
          genderPreferences: addedUserAnswers["genderPreferences"],
          guestPreferences: `${addedUserAnswers["guestPreferences"]}`,
          leaseType: addedUserAnswers["leaseType"],
          petPreferences: `${addedUserAnswers["petPreferences"]}`,
          smokerPreferences: `${addedUserAnswers["smokerPreferences"]}`,
          bio: `${addedUserAnswers["bio"]}`,
          expectedMoveOut: addedUserAnswers["expectedMoveOut"],
          hobbies: addedUserAnswers["hobbies"],
        }),
      })
        .then((response) => response.json())
        .then(async function (data) {
          Cookies.set("needsOnboarding", "true");
          await addImages();
          console.log(data);
        })
        .catch((err) => {
          alert(err);
        });

      async function addImages() {
        // Then POST all pictures (separate endpoint, separate fetch call)
        apiFetch("/images/addImages", {
          method: "POST",
          body: JSON.stringify({
            images: (Array.isArray(addedUserAnswers["pictures"])
              ? addedUserAnswers["pictures"]
              : []
            ).filter(Boolean),
          }),
        })
          .then((response) => response.json())
          .then((data) => {
            navigate("/feed", { replace: true });
            return data;
          });
      }
    }

    // increment index to change to next question, but we only do this if we aren't at the end of the survey
    if (index !== surveyQuestions.length - 1) {
      const newIndex = index + 1;
      const nextQuestion = surveyQuestions[newIndex];
      setIndex(newIndex);
      setQuestion(nextQuestion);
      setCurrSelectedAnswer(restoreAnswerForQuestion(nextQuestion, addedUserAnswers));
    }
  };

  return (
    <div className="overArchingDiv gradient-background">
      {isAuthenticated && (
        <>
          {index === -1 && (
            <motion.div
              key={question?.id}
              className="Survey"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            >
              <Card
                className="surveyIntroCard"
                sx={{
                  height: "100%",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Grid
                  container
                  spacing={2}
                  height={"100%"}
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Grid size={8}>
                    <h2>Let us get to know you.</h2>
                    <p className="mt-3">
                      Take this short quiz to help us understand who you are and
                      what you're looking for in a roommate.
                    </p>
                    <br></br>
                    <Button variant="contained" onClick={next}>
                      Sounds good!
                    </Button>
                  </Grid>
                  <Grid
                    size={4}
                    sx={{
                      height: "100%",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <div className="x">
                      <Player
                        ref={playerRefQuestionnaireIcon}
                        icon={questionnaireIcon}
                        size={window.innerWidth <= 900 ? 150 : 300}
                      />
                    </div>
                  </Grid>
                </Grid>
              </Card>
            </motion.div>
          )}
          {index > -1 && progress < 100 && (
            <>
              <div>
                <LinearProgress
                  determinate
                  variant="outlined"
                  size="sm"
                  color="neutral"
                  thickness={24}
                  value={Number(progress)}
                  sx={{
                    "--LinearProgress-radius": "20px",
                    "--LinearProgress-thickness": "24px",
                    "border-color": "#2e2e2e",
                    width: "70%",
                    transform: "translateX(21.5%);",
                  }}
                >
                  <Typography
                    level="body-xs"
                    sx={{
                      fontWeight: "xl",
                      color: progress > 50 ? "lightgray" : "difference",
                      zIndex: 2000,
                    }}
                  >
                    {`${Math.round(Number(progress))}%`}
                  </Typography>
                </LinearProgress>
              </div>
              <motion.div
                key={question?.id}
                className="Survey"
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
              >
                <>
                  <Card sx={{ height: "100%" }} className="surveyCard">
                    <div className="iconDiv">
                      <ArrowBackIosNewIcon
                        onClick={back}
                        className={`icon surveyBackArrow ${index > 0 ? "" : "invisible"
                          }`}
                        fontSize="large"
                      />
                      <HelpOutlineIcon
                        onClick={handleClickOpen}
                        className="icon surveyHelpIcon"
                        color="primary"
                        fontSize="large"
                      />
                      <SurveyHelp
                        open={openHelpIcon}
                        handleClose={handleClose}
                      />
                    </div>

                    <div className="survey">
                      <div className="surveySection">
                        {error && (
                          <Box sx={{ width: "50%" }}>
                            <Alert severity="error">{error}</Alert>
                          </Box>
                        )}
                        <h1 className="mb-3">Q{index + 1}</h1>
                        <h2>{question?.text}</h2>
                        {question?.subtext && (
                          <p className="mt-3">{question?.subtext}</p>
                        )}
                        <Divider />
                      </div>
                      <br></br>
                      <div className="surveySection" style={{ marginBottom: '2rem' }}>
                        {question?.type === "text" && (
                          <SurveyOptionsText
                            question={question}
                            currSelectedElement={currSelectedElement}
                            setCurrSelectedElement={setCurrSelectedElement}
                            currSelectedAnswer={currSelectedAnswer}
                            setCurrSelectedAnswer={setCurrSelectedAnswer}
                          />
                        )}
                        {question?.type === "buttons" && (
                          <SurveyOptionsButtons
                            question={question}
                            currSelectedElement={currSelectedElement}
                            setCurrSelectedElement={setCurrSelectedElement}
                            currSelectedAnswer={currSelectedAnswer}
                            setCurrSelectedAnswer={setCurrSelectedAnswer}
                          />
                        )}
                        {question?.type === "checkboxes" && (
                          <SurveyOptionsCheckboxes
                            question={question}
                            currSelectedElement={currSelectedElement}
                            setCurrSelectedElement={setCurrSelectedElement}
                            currSelectedAnswer={currSelectedAnswer}
                            setCurrSelectedAnswer={setCurrSelectedAnswer}
                          />
                        )}
                        {question?.type === "select" && (
                          <SurveyOptionsSelect
                            question={question}
                            currSelectedElement={currSelectedElement}
                            setCurrSelectedElement={setCurrSelectedElement}
                            currSelectedAnswer={currSelectedAnswer}
                            setCurrSelectedAnswer={setCurrSelectedAnswer}
                          />
                        )}
                        {question?.type === "slider" && (
                          <SurveyOptionsSlider
                            question={question}
                            currSelectedElement={currSelectedElement}
                            setCurrSelectedElement={setCurrSelectedElement}
                            currSelectedAnswer={currSelectedAnswer}
                            setCurrSelectedAnswer={setCurrSelectedAnswer}
                          />
                        )}
                        {question?.type === "datePicker" && (
                          <SurveyOptionsDatePicker
                            question={question}
                            currSelectedElement={currSelectedElement}
                            setCurrSelectedElement={setCurrSelectedElement}
                            currSelectedAnswer={currSelectedAnswer}
                            setCurrSelectedAnswer={setCurrSelectedAnswer}
                          />
                        )}
                        {question?.type === "pictures" && (
                          <SurveyOptionsPictures
                            question={question}
                            currSelectedElement={currSelectedElement}
                            setCurrSelectedElement={setCurrSelectedElement}
                            currSelectedAnswer={currSelectedAnswer}
                            setCurrSelectedAnswer={setCurrSelectedAnswer}
                          />
                        )}
                        {question?.type === "facialVerification" &&
                          !facialVerificationLoading && (
                            <>
                              <SurveyFacialVerification
                                question={question}
                                currSelectedElement={currSelectedElement}
                                setCurrSelectedElement={setCurrSelectedElement}
                                currSelectedAnswer={currSelectedAnswer}
                                setCurrSelectedAnswer={setCurrSelectedAnswer}
                                realTimePhoto={realTimePhoto}
                                setRealTimePhoto={setRealTimePhoto}
                                identificationPhoto={identificationPhoto}
                                setIdentificationPhoto={setIdentificationPhoto}
                              />
                            </>
                          )}
                        {question?.type === "facialVerification" &&
                          facialVerificationLoading && (
                            <div style={{ justifyContent: "center", display: "flex", alignItems: "center" }}>
                              <CircularProgress color="inherit" /><p style={{marginLeft: "1rem"}}>This may take some time, sit tight!</p>
                            </div>
                          )}
                      </div>
                      <div
                        style={{
                          width: "100%",
                          position: "relative",
                          height: "100%",
                          textAlign: "right",
                        }}
                      >
                        <Button
                          variant="contained"
                          className="next"
                          onClick={next}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  </Card>
                </>
              </motion.div>
            </>
          )}
          {progress === 100 && (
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
              <Box sx={{ height: "100%" }}>
                <CircularProgress
                  size="10rem"
                  style={{ color: "white", marginBottom: "2rem" }}
                  sx={{
                    "--CircularProgress-thickness": "24px",
                  }}
                />
                {/* <h1 className="loadingText">Saving user data...</h1> */}
              </Box>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
};

export default Survey;
