"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

interface MotionPrefs {
  reduced: boolean;
  paused: boolean;
  togglePaused: () => void;
}

const Ctx = createContext<MotionPrefs>({
  reduced: false,
  paused: false,
  togglePaused: () => {},
});

export const useMotionPrefs = () => useContext(Ctx);

const STORAGE_KEY = "iw-motion-paused";

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    try {
      setPaused(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      /* private mode: pause simply does not persist */
    }
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const togglePaused = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  return (
    <Ctx.Provider value={{ reduced, paused, togglePaused }}>
      {children}
    </Ctx.Provider>
  );
}
