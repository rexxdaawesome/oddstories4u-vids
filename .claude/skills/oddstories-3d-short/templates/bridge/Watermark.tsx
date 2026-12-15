// OddStories4U watermark, the only branding taken from cartoon-shorts-studio / cartoon-long-studio (house style):
// channel name in plain white Archivo Black at 50 % opacity, no shadow, top center, on every frame.
//   vertical 1080x1920: 44 px, text top at y = 96      horizontal 1920x1080: 40 px, text top at y = 44
// Sizes are in composition pixels, so `--scale 1.3333` (2K final) scales it with the picture.
// Font: copy ArchivoBlack-Regular.woff2 (OFL) to public/fonts/ once (`cp templates/oddstories/ArchivoBlack-Regular.woff2 public/fonts/`).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useVideoConfig } from "remotion";

export const WATERMARK = "OddStories4U";

let loaded: Promise<void> | null = null;
const loadFont = () => (loaded ??= new FontFace("ArchivoBlack", `url(${staticFile("fonts/ArchivoBlack-Regular.woff2")})`)
  .load().then((f) => { document.fonts.add(f); }));

export const Watermark: React.FC<{ text?: string; opacity?: number }> = ({ text = WATERMARK, opacity = 0.5 }) => {
  const { width, height } = useVideoConfig();
  const [handle] = useState(() => delayRender("watermark font"));
  useEffect(() => { loadFont().then(() => continueRender(handle), () => continueRender(handle)); }, [handle]);
  const vertical = height > width;
  const size = vertical ? 44 : 40, top = vertical ? 96 : 44;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", top, left: 0, right: 0, textAlign: "center", lineHeight: 1,
        fontFamily: "ArchivoBlack, 'Archivo Black', sans-serif", fontSize: size, color: "#ffffff", opacity,
        whiteSpace: "nowrap",
      }}>{text}</div>
    </AbsoluteFill>
  );
};
