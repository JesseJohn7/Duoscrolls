"use client";

import { useCallback, useEffect, useRef } from "react";

export function useLeaveGuard({
  enabled,
  onBackAttempt,
}: {
  enabled: boolean;
  onBackAttempt: () => void;
}) {
  const leavingRef = useRef(false);
  const callbackRef = useRef(onBackAttempt);

  useEffect(() => {
    callbackRef.current = onBackAttempt;
  });

  useEffect(() => {
    if (!enabled) return;

    window.history.pushState(null, "", window.location.href);

    const onPop = () => {
      if (leavingRef.current) return;
      window.history.pushState(null, "", window.location.href);
      callbackRef.current();
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (leavingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [enabled]);

  const allowLeave = useCallback(() => {
    leavingRef.current = true;
  }, []);

  return { allowLeave };
}