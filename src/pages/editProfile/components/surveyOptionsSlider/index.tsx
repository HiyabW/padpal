import * as React from "react";
import "./styles.css";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";

function valuetext(value: number) {
  return `${value}°C`;
}

const minDistance = 1;

type SurveyOptionsSliderProps = {
  defaultMax: number;
  defaultMin: number;
  defaultRange: number[];
  agePreferences: number[];
  setAgePreferences?: React.Dispatch<React.SetStateAction<number[]>>;
};

const SurveyOptionsSlider = ({
  defaultMax,
  defaultMin,
  defaultRange,
  agePreferences,
  setAgePreferences,
}: SurveyOptionsSliderProps) => {
  const [value, setValue] = React.useState([defaultMin, defaultMax]);

  const handleChange = (
    _e: Event,
    newValue: number | number[],
    activeThumb: number
  ) => {
    if (!Array.isArray(newValue)) {
      return;
    }

    if (activeThumb === 0) {
      const nextMin = Math.min(newValue[0], value[1] - minDistance);
      const next = [nextMin, value[1]] as [number, number];
      setValue(next);
      setAgePreferences?.(next);
    } else {
      const nextMax = Math.max(newValue[1], value[0] + minDistance);
      const next = [value[0], nextMax] as [number, number];
      setValue(next);
      setAgePreferences?.(next);
    }
    console.log(agePreferences);
  };

  return (
    <div style={{width:'100%'}}>
      <Box sx={{ width: '75%'}}>
        <Slider
          getAriaLabel={() => "Minimum distance shift"}
          value={value}
          min={defaultRange[0]}
          max={defaultRange[1]}
          onChange={handleChange}
          valueLabelDisplay="auto"
          getAriaValueText={valuetext}
          disableSwap
        />
      </Box>
    </div>
  );
};

export default SurveyOptionsSlider;