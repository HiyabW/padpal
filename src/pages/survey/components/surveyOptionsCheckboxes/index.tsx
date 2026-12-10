import * as React from "react";
import FormGroup from "@mui/material/FormGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import type { SurveyQuestionControlProps } from "../../../../types/surveyComponents";
import "./styles.css";

const SurveyOptionsCheckboxes = ({
  question,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyQuestionControlProps) => {
  const selectedValues = Array.isArray(currSelectedAnswer)
    ? currSelectedAnswer.filter((item): item is string => typeof item === "string")
    : [];

  const selected = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("before: ", selectedValues);
    if (e.target.checked === true) {
      setCurrSelectedAnswer([...selectedValues, e.target.value]);
    } else {
      setCurrSelectedAnswer(
        selectedValues.filter((item) => item !== e.target.value)
      );
    }
  };
  return (
    <FormGroup>
      {question.options?.map((option) => {
        return (
          <FormControlLabel
            value={option.name}
            key={option.name}
            checked={selectedValues.includes(option.name)}
            name={`optionQ${question.id}`}
            control={<Checkbox onChange={selected} checked={selectedValues.includes(option.name)} />}
            label={option.name}
          />
        );
      })}
    </FormGroup>
  );
};

export default SurveyOptionsCheckboxes;