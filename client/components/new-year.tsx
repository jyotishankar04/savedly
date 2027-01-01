"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SnowflakeIcon } from "@hugeicons/core-free-icons";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { InteractiveSnowfall } from "./new-year-snow";

const STORAGE_KEY = "savedly:snowfall";
const NewYearContext = createContext<{ enabled: boolean; toggle: () => void } | null>(null);

function isNewYearWeek() {
  const today = new Date();
  return today.getMonth() === 0 && today.getDate() <= 7;
}

// A dashboard left open overnight should also start and end the celebration.
function subscribeToDay(change: () => void) {
  let timer: number;
  function schedule() {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    timer = window.setTimeout(() => {
      change();
      schedule();
    }, midnight.getTime() - Date.now());
  }
  schedule();
  return () => window.clearTimeout(timer);
}

export function NewYearProvider({ children }: { children: ReactNode }) {
  const celebrating = useSyncExternalStore(subscribeToDay, isNewYearWeek, () => false);
  const reducedMotion = useReducedMotionSafe();
  const [enabled, setEnabled] = useState(readPreference);

  function toggle() {
    setEnabled(!enabled);
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? "off" : "on");
    } catch {
      // The button still works in this tab when storage is blocked.
    }
  }

  return (
    <NewYearContext.Provider value={celebrating ? { enabled, toggle } : null}>
      {children}
      {celebrating && enabled && !reducedMotion && <InteractiveSnowfall />}
    </NewYearContext.Provider>
  );
}

function readPreference() {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function useNewYearGreeting() {
  return useContext(NewYearContext) !== null;
}

export function SnowfallToggle({ mobile = false }: { mobile?: boolean }) {
  const snow = useContext(NewYearContext);
  const reducedMotion = useReducedMotionSafe();
  if (!snow || reducedMotion) return null;

  return (
    <button
      type="button"
      aria-label="Snowfall"
      aria-pressed={snow.enabled}
      title={snow.enabled ? "Turn off snowfall" : "Turn on snowfall"}
      onClick={snow.toggle}
      className={cn(
        "flex items-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        mobile ? "h-11 w-full gap-2.5 rounded-lg px-3 text-sm" : "size-8 justify-center rounded-full border border-border/60",
        snow.enabled ? "bg-sky-500/10 text-sky-700 dark:text-sky-300" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <HugeiconsIcon icon={SnowflakeIcon} strokeWidth={2} className={mobile ? "size-5" : "size-4"} />
      {mobile && <>Snowfall <span className="ml-auto text-xs">{snow.enabled ? "On" : "Off"}</span></>}
    </button>
  );
}
