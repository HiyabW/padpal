import React from "react";
import Button from "@mui/material/Button";

/**
 * PadPal primary/secondary button — maps to design tokens via MUI theme.
 */
const PpButton = React.forwardRef(function PpButton(
  {
    variant = "contained",
    color = "primary",
    disableElevation = true,
    children,
    sx,
    ...rest
  },
  ref
) {
  return (
    <Button
      ref={ref}
      variant={variant}
      color={color}
      disableElevation={disableElevation}
      sx={{
        borderRadius: "var(--radius-md)",
        minHeight: "var(--hit-target)",
        fontFamily: "var(--font-ui)",
        fontSize: "var(--text-md)",
        textTransform: "none",
        fontWeight: 600,
        ...sx,
      }}
      {...rest}
    >
      {children}
    </Button>
  );
});

export default PpButton;
