import React from "react";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs, { type Dayjs } from 'dayjs';

import "./styles.css";


type SurveyOptionsDatePickerProps = {
  expectedMoveOut: string;
  setExpectedMoveOut: (value: string) => void;
  sx?: object;
};

const SurveyOptionsDatePicker = ({
  expectedMoveOut,
  setExpectedMoveOut,
  sx,
}: SurveyOptionsDatePickerProps) => {
  const selected = (value: Dayjs | null) => {
    if (!value) return;
    const legacyDate = (value as unknown as { $d?: Date }).$d ?? value.toDate();
    const formattedSelectedDate = new Intl.DateTimeFormat('en-US', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit' 
    }).format(legacyDate);
    setExpectedMoveOut(formattedSelectedDate);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DemoContainer components={["DatePicker"]} sx={{ width: "100%", ...sx }}>
        <DatePicker
          disableFuture={false}
          disablePast={true}
          onChange={selected}
          label="Select a date"
          value={dayjs(expectedMoveOut)}
        />
      </DemoContainer>
    </LocalizationProvider>
  );
};

export default SurveyOptionsDatePicker;