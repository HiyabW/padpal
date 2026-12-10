import * as React from "react";
import "./styles.css";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import type { SurveyQuestionControlProps } from "../../../../types/surveyComponents";
import type { SliderRangeAnswer } from "../../../../types/survey";

function valuetext(value: number) {
  return `${value}°C`;
}

const minDistance = 1;

function isSliderRangeEntry(
  entry: unknown
): entry is SliderRangeAnswer {
  return (
    typeof entry === "object" &&
    entry != null &&
    "min" in entry &&
    "max" in entry &&
    typeof (entry as SliderRangeAnswer).min === "number" &&
    typeof (entry as SliderRangeAnswer).max === "number"
  );
}

const SurveyOptionsSlider = ({
  question,
  currSelectedElement,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyQuestionControlProps) => {
  const savedRange =
    Array.isArray(currSelectedAnswer) && isSliderRangeEntry(currSelectedAnswer[0])
      ? currSelectedAnswer[0]
      : null;

  const value = savedRange
    ? [savedRange.min, savedRange.max]
    : [question.min ?? 0, question.max ?? 100];

  const handleChange = (
    e: Event,
    newValue: number | number[],
    activeThumb: number
  ) => {
    if (e.target instanceof HTMLElement) {
      setCurrSelectedElement(e.target);
    }

    if (!Array.isArray(newValue)) {
      return;
    }

    if (activeThumb === 0) {
      const nextMin = Math.min(newValue[0], value[1] - minDistance);
      setCurrSelectedAnswer([{ min: nextMin, max: value[1] }]);
    } else {
      const nextMax = Math.max(newValue[1], value[0] + minDistance);
      setCurrSelectedAnswer([{ min: value[0], max: nextMax }]);
    }
  };

  return (
    <div>
      <Box sx={{ width: 300 }}>
        <Slider
          getAriaLabel={() => "Minimum distance shift"}
          value={value}
          min={question.min}
          max={question.max}
          onChange={handleChange}
          valueLabelDisplay="auto"
          getAriaValueText={valuetext}
          disableSwap
        />
      </Box>
    </div>
  );
};

export default SurveyOptionsSlider;