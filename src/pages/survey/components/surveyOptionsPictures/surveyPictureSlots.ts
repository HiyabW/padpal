/** Empty slot indexes to fill from a multi-file pick, starting at `startIndex`. */
export function planSurveyUploads(
  slots: Array<string | null>,
  startIndex: number,
  fileCount: number
): number[] {
  if (fileCount <= 0) return [];

  const emptyIndices = slots
    .map((value, index) => (value ? -1 : index))
    .filter((index) => index >= 0);

  return [
    ...emptyIndices.filter((index) => index >= startIndex),
    ...emptyIndices.filter((index) => index < startIndex),
  ].slice(0, fileCount);
}
