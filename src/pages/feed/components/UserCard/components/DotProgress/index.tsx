/**
 * @fileoverview Photo carousel progress dots with previous/next buttons.
 */

import React from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import IconButton from "@mui/material/IconButton";
import type { FeedImageEntry, FeedUser } from "../../../../../../types/feed";
import "./styles.css";

type DotProgressProps = {
  steps: FeedImageEntry[];
  currentStep: number;
  user: FeedUser;
  nextPicture: () => void;
  previousPicture: () => void;
  imageIndex: number;
  images: FeedImageEntry[];
};

/**
 * Dots for each photo, filled up to the current one, between previous/next buttons.
 * @param props - Steps, current step, photo index, images and the previous/next handlers.
 * @returns The progress row.
 */
const DotProgress = ({
  steps,
  currentStep,
  nextPicture,
  previousPicture,
  imageIndex,
  images,
}: DotProgressProps) => {
  return (
    <div className="dot-progress">
      <IconButton
        className="mobilePictureCaroselButtons"
        sx={{ marginRight: "4rem"}}
        disabled={imageIndex === 0}
      >
        <ChevronLeftIcon sx={{marginBottom: '0.5rem'}} onClick={previousPicture} />
      </IconButton>

      {steps.map((step, index) => {
        return (
          <span key={index} className={`dot ${index <= currentStep ? "active" : ""}`} />
        );
      })}

      <IconButton
        className="mobilePictureCaroselButtons"
        sx={{ marginLeft: "4rem"}}
        disabled={imageIndex === images.length - 1}
      >
        <ChevronRightIcon sx={{marginBottom: '0.5rem'}} onClick={nextPicture} />
      </IconButton>
    </div>
  );
};

export default DotProgress;