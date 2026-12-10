import * as React from "react";
import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";

type SelectOptionButtonsProps = {
  option: string;
  currSelectedAnswer: string[];
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<string[]>>;
};

export default function SelectOptionButtons({
  option,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SelectOptionButtonsProps) {
  const removeOptionFromSelectedAnswer = (e: React.MouseEvent<HTMLButtonElement>) => {
    const currSelectedAnswerTemp = currSelectedAnswer.filter(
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