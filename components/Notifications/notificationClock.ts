import { formatDistance } from "date-fns/formatDistance";
import { startOfDay } from "date-fns/startOfDay";
import { useMemo, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let now = Date.now();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((notify) => notify());
    }, 60_000);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function getDay() {
  return startOfDay(now).getTime();
}

export function useNotificationDay() {
  return useSyncExternalStore(subscribe, getDay, getDay);
}

export function useNotificationTimeAgo(createdAt: string) {
  const getTimeAgo = useMemo(() => {
    const timestamp = Date.parse(createdAt);
    if (Number.isNaN(timestamp)) return () => null;

    let lastNow: number | undefined;
    let label: string;
    return () => {
      if (lastNow !== now) {
        label = formatDistance(timestamp, now, { addSuffix: true }).replace(
          /^about /,
          "",
        );
        lastNow = now;
      }
      return label;
    };
  }, [createdAt]);

  return useSyncExternalStore(subscribe, getTimeAgo, getTimeAgo);
}
