import * as React from "react";
import TextField from "@mui/material/TextField";
import "./styles.css";
import Autocomplete from "@mui/material/Autocomplete";
import cities from "./cities";
import hobbies from "./hobbies";
import Box from "@mui/material/Box";
import SelectOptionButtons from "./components/selectOptionButtons";
import type { SurveyQuestionControlProps } from "../../../../types/surveyComponents";

type SelectOption = { label: string; iconHex?: string };

const SurveyOptionsSelect = ({
  question,
  currSelectedElement,
  setCurrSelectedElement,
  currSelectedAnswer,
  setCurrSelectedAnswer,
}: SurveyQuestionControlProps) => {
  const selectedValues = Array.isArray(currSelectedAnswer)
    ? currSelectedAnswer.filter((item): item is string => typeof item === "string")
    : [];

  const updateAnswer = (
    _event: React.SyntheticEvent,
    value: SelectOption | string | null,
    reason?: string
  ) => {
    if (reason === "clear" || value == null || typeof value === "string") {
      return;
    }
    if (selectedValues.includes(value.label)) {
      return;
    }
    setCurrSelectedElement(null);
    setCurrSelectedAnswer([...selectedValues, value.label]);
  };

  const input = question.label === "hobbies" ? hobbies : cities;

  return (
    <Box>
      <Autocomplete
        onChange={updateAnswer}
        disablePortal
        disabled={selectedValues.length === 4}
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
        {selectedValues.map((option) => {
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