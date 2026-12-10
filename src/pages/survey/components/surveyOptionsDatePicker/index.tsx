import React from "react";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { MobileDatePicker } from "@mui/x-date-pickers/MobileDatePicker";
import dayjs, { type Dayjs } from "dayjs";

import "./styles.css";
import type { SurveyQuestionControlProps } from "../../../../types/surveyComponents";

const today = new Date();
const eighteenYearsAgo = new Date(today);

eighteenYearsAgo.setFullYear(today.getFullYear() - 18);
const eighteenYearsAgoFormatted = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(eighteenYearsAgo);

const SurveyOptionsDatePicker = ({
  question,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyQuestionControlProps) => {
  const selected = (value: Dayjs | null) => {
    setCurrSelectedElement(value as unknown as HTMLElement);
    try {
      const legacyDate = (value as unknown as { $d?: Date } | null)?.$d;
      setCurrSelectedAnswer(legacyDate ?? value?.toDate() ?? null);
    } catch {
      setCurrSelectedAnswer(null);
    }
    console.log(currSelectedAnswer);
  };

  const maxDate =
    question.label === "age" ? dayjs(eighteenYearsAgoFormatted) : undefined;

  const pickerValue =
    currSelectedAnswer instanceof Date
      ? dayjs(currSelectedAnswer)
      : currSelectedAnswer
        ? dayjs(String(currSelectedAnswer))
        : null;

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DemoContainer components={["MobileDatePicker"]}>
        <MobileDatePicker
          disableFuture={question.label === "age" ? true : false}
          disablePast={question.label === "age" ? false : true}
          maxDate={maxDate}
          value={pickerValue}
          onChange={selected}
          label="Select a date"
        />
      </DemoContainer>
    </LocalizationProvider>
  );
};

export default SurveyOptionsDatePicker;