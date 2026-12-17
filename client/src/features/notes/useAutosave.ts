/**
 * Save a value a moment after the user stops typing.
 * Returns the current status so the page can show "Saving..." / "Saved".
 */
import { useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export function useAutosave<T>(value: T, save: (value: T) => Promise<unknown>, delayMs = 800) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const first = useRef(true);
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    if (first.current) {
      first.current = false; // don't save the value we just loaded
      return;
    }
    setStatus("saving");
    const timer = window.setTimeout(() => {
      saveRef
        .current(value)
        .then(() => setStatus("saved"))
        .catch(() => setStatus("error"));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return status;
}
