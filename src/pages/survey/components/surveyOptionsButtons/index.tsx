import React from "react";
import Button from "@mui/material/Button";
import type { SurveyQuestionControlProps } from "../../../../types/surveyComponents";
import "./styles.css";

const SurveyOptionsButtons = ({
  question,
  currSelectedElement,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyQuestionControlProps) => {
  const selected = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (currSelectedElement) {
      currSelectedElement.classList.remove("selected");
    }
    e.currentTarget.classList.add("selected");
    setCurrSelectedElement(e.currentTarget);
    console.log(currSelectedAnswer);
    setCurrSelectedAnswer(e.currentTarget.value);
  };
  return (
    <ul className="buttonList" style={{listStyleType:'none', padding:0}}>
      {question.options?.map((option) => {
        const isSelected = currSelectedAnswer === option.name;
        return (
          <li className="buttonListItem" key={option.name}>
            <Button
            className={`buttonListElement ${isSelected ? "selected" : ""}`}
            variant={isSelected ? "contained" : "outlined"}
              onClick={(e) => {
                selected(e);
              }}
              value={option.name}
            >
              {option.name}
            </Button>
          </li>
        );
      })}
    </ul>
  );
};

export default SurveyOptionsButtons;