import React, { useEffect, useState } from "react";
import { Composition, continueRender, delayRender, staticFile } from "remotion";
import { REGISTRY } from "__COMPONENTS_DIR__";
import { DATAVIZ } from "__DATAVIZ_THEME__";

// 字体文件来自主题的 font.files（public/ 下的路径，可选字重）
const FONT_FILES = DATAVIZ.font.files ?? [];

const WithFonts: React.FC<{ C: React.FC }> = ({ C }) => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(FONT_FILES.map(([n, f, w]) => new FontFace(n, `url(${staticFile(f)})`, w ? { weight: w } : {}).load().then((x) => document.fonts.add(x)))).then(() => continueRender(handle));
  }, [handle]);
  return <C />;
};

export const Root: React.FC = () => (
  <>
    {REGISTRY.map((r) => (
      <Composition key={r.id} id={r.id} component={() => <WithFonts C={r.C} />} durationInFrames={r.duration} fps={30} width={1920} height={1080} />
    ))}
  </>
);
