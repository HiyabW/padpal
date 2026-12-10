import * as React from "react";
import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";
import type { SurveyAnswerValue } from "../../../../../types/survey";

type SelectOptionButtonsProps = {
  option: string;
  currSelectedAnswer: SurveyAnswerValue;
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<SurveyAnswerValue>>;
};

export default function SelectOptionButtons({
  option,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SelectOptionButtonsProps) {
  const removeOptionFromSelectedAnswer = (e: React.MouseEvent<HTMLButtonElement>) => {
    const current = Array.isArray(currSelectedAnswer)
      ? currSelectedAnswer.filter((item): item is string => typeof item === "string")
      : [];
    const currSelectedAnswerTemp = current.filter(
      (item) => item !== e.currentTarget.value
    );
    setCurrSelectedAnswer(currSelectedAnswerTemp);
    console.log(currSelectedAnswerTemp, e.currentTarget);
  };

  const buttons = [
    <Button key={`${option}`}>{`${option}`}</Button>,
    <Button key={`${option}-remove`} value={`${option}`} onClick={removeOptionFromSelectedAnswer}>
      x
    </Button>,
  ];
  return (
    <ButtonGroup color="primary" aria-label="Medium-sized button group" sx={{m: 0.5}}>
      {buttons}
    </ButtonGroup>
  );
}