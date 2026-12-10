import * as React from "react";
import TextField from "@mui/material/TextField";
import "./styles.css";
import Autocomplete from "@mui/material/Autocomplete";
import cities from "./cities";
import hobbies from "./hobbies";
import Box from "@mui/material/Box";
import SelectOptionButtons from "./components/selectOptionButtons";
import type { SurveyQuestion } from "../../../../types/survey";

type SelectOption = { label: string; iconHex?: string };

type SurveyOptionsSelectProps = {
  question: SurveyQuestion;
  currSelectedElement: HTMLElement | null;
  setCurrSelectedElement: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  currSelectedAnswer: string[];
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<string[]>>;
};

const SurveyOptionsSelect = ({
  question,
  currSelectedElement,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyOptionsSelectProps) => {
  const updateAnswer = (
    _event: React.SyntheticEvent,
    value: SelectOption | string | null,
    reason?: string
  ) => {
    if (reason === "clear" || value == null || typeof value === "string") {
      return;
    }
    if (currSelectedAnswer.includes(value.label)) {
      return;
    }
    setCurrSelectedElement(null);
    setCurrSelectedAnswer([...currSelectedAnswer, value.label]);
  };

  const input = question.label === "hobbies" ? hobbies : cities;

  return (
    <Box>
      <Autocomplete
        onChange={updateAnswer}
        disablePortal
        options={input as SelectOption[]}
        sx={{ width: 300 }}
        renderOption={(props, option: SelectOption) => {
          const { key, ...optionProps } = props;
          return (
            <Box
              key={key}
              component="li"
              sx={{ "& > img": { mr: 2, flexShrink: 0 } }}
              {...optionProps}
            >
              {option.iconHex && `${option.iconHex}  `} {option.label}
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField {...params} label={question.label} />
        )}
      />

      <Box id="selectedOptions" sx={{ my: 2, overflow: 'scroll' }}>
        {currSelectedAnswer.map((option) => {
          return (
            <SelectOptionButtons
              key={option}
              option={option}
              currSelectedAnswer={currSelectedAnswer}
              setCurrSelectedAnswer={setCurrSelectedAnswer}
            />
          );
        })}
      </Box>
    </Box>
  );
};

export default SurveyOptionsSelect;