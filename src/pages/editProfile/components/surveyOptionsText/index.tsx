import React from "react";
import "./styles.css";
import TextField from "@mui/material/TextField";
import type { SurveyQuestion } from "../../../../types/survey";
import type { SurveyAnswerValue } from "../../../../types/survey";

type SurveyOptionsTextProps = {
  question: SurveyQuestion;
  currSelectedElement: HTMLElement | null;
  setCurrSelectedElement: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  currSelectedAnswer: SurveyAnswerValue;
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<SurveyAnswerValue>>;
};

const SurveyOptionsText = ({
  question,
  currSelectedElement,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyOptionsTextProps) => {
  const updateAnswer = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (currSelectedElement) {
      currSelectedElement.classList.remove("selected");
    }
    e.target.classList.add("selected");
    setCurrSelectedElement(e.target);
    console.log(currSelectedAnswer);
    setCurrSelectedAnswer(e.target.value);
  };

  
  return (
    <div>
      <TextField
        onChange={updateAnswer}
        id="outlined-basic"
        label={question.placeholder}
        variant="standard"
        className="textFieldSurvey"
      />
    </div>
  );
};

export default SurveyOptionsText;