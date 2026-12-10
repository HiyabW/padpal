import React, { useState } from "react";
import "./styles.css";
import Grid from "@mui/material/Grid2";
import Button from "@mui/material/Button";
import styled from "@mui/material/styles/styled";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import IconButton from "@mui/material/IconButton";
import CancelIcon from "@mui/icons-material/Cancel";
import Camera from "./components/Camera";
import Modal from "react-bootstrap/Modal";
import type { SurveyQuestion } from "../../../../types/survey";
import type { SurveyAnswerValue } from "../../../../types/survey";

type ModalProps = {
  show: boolean;
  onHide: () => void;
  url: string | null;
  setUrl: React.Dispatch<React.SetStateAction<string | null>>;
  setRealTimePhoto: React.Dispatch<React.SetStateAction<string | null>>;
  setModalShow: React.Dispatch<React.SetStateAction<boolean>>;
};

function MyVerticallyCenteredModal(props: ModalProps) {
  function saveRealTimePhoto() {
    props.setRealTimePhoto(props.url);
    props.setModalShow(false);
  }

  return (
    <Modal
      {...props}
      size="lg"
      aria-labelledby="contained-modal-title-vcenter"
      centered
    >
      <Modal.Header closeButton>
        <Modal.Title id="contained-modal-title-vcenter">
          Say cheese!
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>Make sure you take a clear photo of youself in a well lit room</p>
        <br></br>
        <Camera url={props.url} setUrl={props.setUrl} />
      </Modal.Body>
      <Modal.Footer>
        <Button
          variant="contained"
          disableElevation
          onClick={saveRealTimePhoto}
        >
          Save
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

type SurveyFacialVerificationProps = {
  question: SurveyQuestion;
  currSelectedElement: HTMLElement | null;
  setCurrSelectedElement: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  realTimePhoto: string | null;
  setRealTimePhoto: React.Dispatch<React.SetStateAction<string | null>>;
  identificationPhoto: string | null;
  setIdentificationPhoto: React.Dispatch<React.SetStateAction<string | null>>;
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<SurveyAnswerValue>>;
  currSelectedAnswer?: SurveyAnswerValue;
};

const SurveyFacialVerification = ({
  currSelectedElement,
  setCurrSelectedElement,
  realTimePhoto,
  setRealTimePhoto,
  identificationPhoto,
  setIdentificationPhoto,
}: SurveyFacialVerificationProps) => {
  const [modalShow, setModalShow] = React.useState(false);
  const [url, setUrl] = useState<string | null>(null);

  const VisuallyHiddenInput = styled("input")({
    clip: "rect(0 0 0 0)",
    clipPath: "inset(50%)",
    height: 1,
    overflow: "hidden",
    position: "absolute",
    bottom: 0,
    left: 0,
    whiteSpace: "nowrap",
    width: 1,
  });

  const cancel = (_e: React.MouseEvent, imageNumber: number) => {
    if (imageNumber === 1) {
      setRealTimePhoto(null);
      setUrl(null);
    }
    if (imageNumber === 2) {
      setIdentificationPhoto(null);
    }
  };

  const updateAnswer = (
    e: React.ChangeEvent<HTMLInputElement>,
    imageNumber: number
  ) => {
    if (currSelectedElement) {
      currSelectedElement.classList.remove("selected");
    }
    e.target.classList.add("selected");
    setCurrSelectedElement(e.target);

  const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      console.log(reader.result);
      if (imageNumber === 1) {
        setRealTimePhoto(result);
      }
      if (imageNumber === 2) {
        setIdentificationPhoto(result);
      }
    };
    reader.onerror = (error) => {
      console.log("Error: ", error);
    };
  };

  return (
    <>
      <MyVerticallyCenteredModal
        show={modalShow}
        onHide={() => setModalShow(false)}
        url={url}
        setUrl={setUrl}
        setRealTimePhoto={setRealTimePhoto}
        setModalShow={setModalShow}
      />
      <Grid container className="surveyPictureDiv" spacing={2}>
        <Grid
          className={`surveyPictureDivItem ${realTimePhoto ? "selected" : ""}`}
          size={4}
        >
          {realTimePhoto && (
            <>
              <IconButton tabIndex={-1} className="surveyImageCancel">
                <CancelIcon fontSize="large" onClick={(e) => cancel(e, 1)} />
              </IconButton>
              <img src={realTimePhoto} className="surveyImage" alt="" />
            </>
          )}
          {!realTimePhoto && (
            <>
              <IconButton tabIndex={-1} onClick={() => setModalShow(true)}>
                <AddCircleOutlineIcon className="addImageIcon" fontSize="large" />
              </IconButton>
            </>
          )}
        </Grid>

        <Grid
          className={`surveyPictureDivItem ${identificationPhoto ? "selected" : ""
            }`}
          size={4}
        >
          {identificationPhoto && (
            <>
              <IconButton tabIndex={-1} className="surveyImageCancel">
                <CancelIcon fontSize="large" onClick={(e) => cancel(e, 2)} />
              </IconButton>
              <img src={identificationPhoto} className="surveyImage" alt="" />
            </>
          )}
          {!identificationPhoto && (
            <IconButton component="label" tabIndex={-1}>
              <AddCircleOutlineIcon className="addImageIcon" fontSize="large" />
              <VisuallyHiddenInput
                accept="image/png, image/gif, image/jpeg"
                type="file"
                onChange={(e) => updateAnswer(e, 2)}
                className="picturesSurvey"
              />
            </IconButton>
          )}
        </Grid>
      </Grid>
    </>
  );
};

export default SurveyFacialVerification;