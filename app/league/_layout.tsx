import { Redirect, useGlobalSearchParams, useSegments } from "expo-router";

export default function LeagueLinkLayout() {
  const [section, sport] = useSegments();
  const params = useGlobalSearchParams();

  if (section !== "league" || !sport) {
    return null;
  }

  return (
    <Redirect
      href={{
        pathname: "/(tabs)/(league)/league/[sport]",
        params: { ...params, sport },
      }}
      withAnchor
    />
  );
}
