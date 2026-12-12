/**
 * @fileoverview Props shared by the survey question controls.
 */

import type React from "react";
import type { SurveyAnswerValue, SurveyQuestion } from "./survey";

export type SurveyQuestionControlProps = {
  question: SurveyQuestion;
  currSelectedElement: HTMLElement | null;
  setCurrSelectedElement: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  currSelectedAnswer: SurveyAnswerValue;
  setCurrSelectedAnswer: React.Dispatch<React.SetStateAction<SurveyAnswerValue>>;
};

export type SurveyOption = {
  name: string;
};