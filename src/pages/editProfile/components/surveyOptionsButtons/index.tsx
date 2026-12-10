import React from "react";
import Button from "@mui/material/Button";
import type { SurveyOption } from "../../../../types/surveyComponents";
import "./styles.css";

type SurveyOptionsButtonsProps = {
  genderPreferences: string[];
  setGenderPreferences: React.Dispatch<React.SetStateAction<string[]>>;
  currSelectedElement: HTMLElement | null;
  setCurrSelectedElement: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  currSelectedAnswer: string;
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<string>>;
  options: SurveyOption[];
};

const SurveyOptionsButtons = ({
  currSelectedElement,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
  options,
}: SurveyOptionsButtonsProps) => {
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
    <ul className="buttonList">
      {options.map((option) => {
        return (
          <li className="buttonListItem" key={option.name}>
            <Button
            className="buttonListElement"
            variant="outlined"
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