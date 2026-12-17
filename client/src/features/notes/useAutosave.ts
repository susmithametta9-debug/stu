/**
 * Save a value a moment after the user stops typing.
 * Returns the current status so the page can show "Saving..." / "Saved".
 */
import { useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export function useAutosave<T>(value: T, save: (value: T) => Promise<unknown>, delayMs = 800) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  // What is already stored, so reopening (or an editor tidying up the
  // loaded text) never counts as a change.
  const lastSaved = useRef(JSON.stringify(value));
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    const serialized = JSON.stringify(value);
    if (serialized === lastSaved.current) return;
    setStatus("saving");
    const timer = window.setTimeout(() => {
      saveRef
        .current(value)
        .then(() => {
          lastSaved.current = serialized;
          setStatus("saved");
        })
        .catch(() => setStatus("error"));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return status;
}
