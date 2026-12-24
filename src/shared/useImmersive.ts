import { useContext, useEffect } from "react";
import { ImmersiveContext } from "./immersiveContext";

/** Asks the shell to remove its chrome while `active` and the calling component is mounted. */
export function useImmersive(active = true): void {
  const set = useContext(ImmersiveContext);
  useEffect(() => {
    if (!active) return;
    set(true);
    return () => {
      set(false);
    };
  }, [set, active]);
}
