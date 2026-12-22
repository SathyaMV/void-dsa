import { useEffect, useState } from "react";
import type { PythonStatus } from "../../runtime/client";

/** Pyodide's loading state, without importing the runner until it's needed. */
export function usePythonStatus(): PythonStatus {
  const [status, setStatus] = useState<PythonStatus>("idle");
  useEffect(() => {
    let off: (() => void) | undefined;
    let cancelled = false;
    import("../../runtime/client").then((c) => {
      if (cancelled) return;
      setStatus(c.getPythonStatus());
      const unsubscribe = c.onPythonStatus(setStatus);
      off = () => void unsubscribe();
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }, []);
  return status;
}
