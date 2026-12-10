import React, { useRef } from "react";
import Webcam from "react-webcam";
import Button from "@mui/material/Button";

type CameraProps = {
  url: string | null;
  setUrl: React.Dispatch<React.SetStateAction<string | null>>;
};

const Camera = ({ url, setUrl }: CameraProps) => {
  const webcamRef = useRef<Webcam | null>(null);

  const capturePhoto = React.useCallback(async () => {
    const imageSrc = webcamRef.current?.getScreenshot() ?? null;
    setUrl(imageSrc);
  }, [setUrl]);

  return (
    <>
      {url && (
        <div>
          <img src={url} alt="Screenshot" />
        </div>
      )}
      {!url && (
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/png"
          mirrored={true}
        />
      )}
      <br></br>

      <Button variant="contained" disableElevation onClick={capturePhoto} sx={{marginRight: '0.5rem'}}>
        Capture
      </Button>
      <Button variant="outlined" onClick={() => setUrl(null)}>
        Refresh
      </Button>
    </>
  );
};

export default Camera;