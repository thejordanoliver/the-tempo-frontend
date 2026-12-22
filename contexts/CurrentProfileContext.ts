import type { useProfile } from "hooks/UserHooks/useProfile";
import { createContext, useContext } from "react";

export const CurrentProfileContext = createContext<ReturnType<
  typeof useProfile
> | null>(null);

export function useCurrentProfile() {
  const profile = useContext(CurrentProfileContext);
  if (!profile) throw new Error("CurrentProfileContext is missing");
  return profile;
}
