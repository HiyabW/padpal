import React from "react";
import "./styles.css";
import Grid from "@mui/material/Grid2";
import styled from "@mui/material/styles/styled";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import IconButton from "@mui/material/IconButton";
import CancelIcon from "@mui/icons-material/Cancel";
import CircularProgress from "@mui/material/CircularProgress";
import { deleteProfileImage, uploadProfileImage } from "../../../../utils/uploadImage";
import type { ProfileImages } from "../../../../types/profile";
import type { MutableRefObject } from "react";

type SurveyOptionsPicturesProps = {
  images: MutableRefObject<ProfileImages | null>;
  image1: string | null;
  setImage1: React.Dispatch<React.SetStateAction<string | null>>;
  image2: string | null;
  setImage2: React.Dispatch<React.SetStateAction<string | null>>;
  image3: string | null;
  setImage3: React.Dispatch<React.SetStateAction<string | null>>;
};

const SurveyOptionsPictures = ({
  image1,
  setImage1,
  image2,
  setImage2,
  image3,
  setImage3,
}: SurveyOptionsPicturesProps) => {
  const [uploadingSlot, setUploadingSlot] = React.useState<number | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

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

  const getImageForSlot = (imageNumber: number) => {
    if (imageNumber === 1) {
      return image1;
    }
    if (imageNumber === 2) {
      return image2;
    }
    return image3;
  };

  const cancel = async (_e: React.MouseEvent, imageNumber: number) => {
    const removedUrl = getImageForSlot(imageNumber);

    if (imageNumber === 1) {
      setImage1(null);
    }
    if (imageNumber === 2) {
      setImage2(null);
    }
    if (imageNumber === 3) {
      setImage3(null);
    }

    setUploadError(null);

    if (!removedUrl) {
      return;
    }

    try {
      await deleteProfileImage(removedUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete image";
      setUploadError(message);
    }
  };

  const setImageForSlot = (imageNumber: number, imageUrl: string) => {
    if (imageNumber === 1) {
      setImage1(imageUrl);
    }
    if (imageNumber === 2) {
      setImage2(imageUrl);
    }
    if (imageNumber === 3) {
      setImage3(imageUrl);
    }
  };

  const updateAnswer = async (
    e: React.ChangeEvent<HTMLInputElement>,
    imageNumber: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    e.target.classList.add("selected");
    setUploadError(null);
    setUploadingSlot(imageNumber);

    const previousUrl = getImageForSlot(imageNumber);

    try {
      const imageUrl = await uploadProfileImage(file);
      setImageForSlot(imageNumber, imageUrl);

      if (previousUrl && previousUrl !== imageUrl) {
        await deleteProfileImage(previousUrl);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to upload image";
      setUploadError(message);
    } finally {
      setUploadingSlot(null);
      e.target.value = "";
    }
  };

  const renderSlot = (imageNumber: number, imageValue: string | null) => {
    const isUploading = uploadingSlot === imageNumber;

    return (
      <Grid
        className={`surveyPictureDivItem ${imageValue ? "selected" : ""}`}
        size={4}
        key={imageNumber}
      >
        {isUploading && (
          <CircularProgress size={48} className="surveyImageUploading" />
        )}
        {imageValue && !isUploading && (
          <>
            <IconButton tabIndex={-1} className="surveyImageCancel">
              <CancelIcon fontSize="large" onClick={(e) => cancel(e, imageNumber)} />
            </IconButton>
            <img src={imageValue} className="surveyImage" alt="" />
          </>
        )}
        {!imageValue && !isUploading && (
          <IconButton component="label" tabIndex={-1}>
            <AddCircleOutlineIcon className="addImageIcon" fontSize="large" />
            <VisuallyHiddenInput
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => updateAnswer(e, imageNumber)}
              className="picturesSurvey"
            />
          </IconButton>
        )}
      </Grid>
    );
  };

  return (
    <>
      {uploadError && <p className="surveyImageUploadError">{uploadError}</p>}
      <Grid container className="surveyPictureDiv" spacing={2}>
        {renderSlot(1, image1)}
        {renderSlot(2, image2)}
        {renderSlot(3, image3)}
      </Grid>
    </>
  );
};

export default SurveyOptionsPictures;