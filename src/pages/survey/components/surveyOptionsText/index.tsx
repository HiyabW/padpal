import React from "react";
import "./styles.css";
import TextField from "@mui/material/TextField";
import type { SurveyQuestionControlProps } from "../../../../types/surveyComponents";

const SurveyOptionsText = ({
  question,
  currSelectedElement,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyQuestionControlProps) => {
  const value = typeof currSelectedAnswer === "string" ? currSelectedAnswer : "";

  const updateAnswer = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (currSelectedElement) {
      currSelectedElement.classList.remove("selected");
    }
    e.target.classList.add("selected");
    setCurrSelectedElement(e.target);
    console.log(currSelectedAnswer);
    setCurrSelectedAnswer(e.target.value);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  };

    return (
      <div>
        <TextField
          sx={{ width: '70%' }}
          multiline
          value={value}
          onChange={updateAnswer}
          id="outlined-basic"
          label={question.placeholder}
          variant="standard"
          className="textFieldSurvey"
          inputProps={{
            maxLength: 176,
          }}
          onKeyDown={handleKeyDown}

        />
      </div>
    );
  };

  export default SurveyOptionsText;