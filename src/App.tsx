import { useEffect, useRef } from "react";
import { mountMonochordAtlas } from "./bootstrap-app.js";

export function App() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hostRef.current) {
      return undefined;
    }

    return mountMonochordAtlas(hostRef.current);
  }, []);

  return <div id="app" ref={hostRef}></div>;
}
