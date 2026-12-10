import * as React from "react";
import FormGroup from "@mui/material/FormGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import type { SurveyOption } from "../../../../types/surveyComponents";
import "./styles.css";

type SurveyOptionsCheckboxesProps = {
  currSelectedAnswer: string[];
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<string[]>>;
  options: SurveyOption[];
};

const SurveyOptionsCheckboxes = ({
  currSelectedAnswer,
  setCurrSelectedAnswer,
  options,
}: SurveyOptionsCheckboxesProps) => {
  const selected = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked === true) {
      setCurrSelectedAnswer([...currSelectedAnswer, e.target.value]);
    } else {
      setCurrSelectedAnswer(
        currSelectedAnswer.filter((item) => item !== e.target.value)
      );
    }
  };
  return (
    <FormGroup>
      {options.map((option) => {
        return (
          <FormControlLabel
            value={option.name}
            key={option.name}
            name={`option-${option.name}`}
            control={
              <Checkbox
                onChange={selected}
                checked={currSelectedAnswer.includes(option.name)}
              />
            }
            label={option.name}
          />
        );
      })}
    </FormGroup>
  );
};

export default SurveyOptionsCheckboxes;