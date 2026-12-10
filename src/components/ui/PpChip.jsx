import React from "react";
import Chip from "@mui/material/Chip";

/**
 * PadPal chip for inert labels (hobbies, preferences). Not interactive by default.
 */
const PpChip = React.forwardRef(function PpChip(
  {
    label,
    variant = "filled",
    outlined = false,
    sx,
    ...rest
  },
  ref
) {
  return (
    <Chip
      ref={ref}
      label={label}
      variant={outlined ? "outlined" : variant}
      clickable={false}
      sx={{
        borderRadius: "var(--radius-pill)",
        fontFamily: "var(--font-ui)",
        fontSize: "var(--text-sm)",
        height: "auto",
        py: 0.5,
        m: 0.25,
        backgroundColor: outlined
          ? "transparent"
          : "var(--color-brand)",
        color: outlined
          ? "var(--color-text-primary)"
          : "var(--color-bg-elevated)",
        borderColor: outlined ? "var(--color-border)" : undefined,
        "& .MuiChip-label": {
          px: 1.25,
          whiteSpace: "normal",
        },
        ...sx,
      }}
      {...rest}
    />
  );
});

export default PpChip;
