import { CBStandingsList } from "components/Sports/Baseball/Standings/CBStandingsList";
import type { CollegeConferenceLeague } from "constants/conferences/collegeConferences";
import { useConferenceStandings } from "hooks/BasketballHooks/useConferenceStandings";
import { useState } from "react";
import { ConferenceStandingsList } from "./ConferenceStandingsList";
import Rankings from "./Rankings";

type Props = {
  league: CollegeConferenceLeague | "cfb" | "mcbb" | "wcbb";
  groupId: number | null;
  showSeasonPicker?: boolean;
};

export function CollegeConferenceStandings({
  league,
  groupId,
  showSeasonPicker = false,
}: Props) {
  const [year, setYear] = useState<string>();
  const {
    season,
    availableSeasons,
    conferences,
    conferencesLoading,
    ConferencesRefreshing,
    conferencesError,
    refresh,
  } = useConferenceStandings(league, groupId, {
    enabled: groupId !== null,
    season: year,
  });

  if (groupId !== null) {
    const seasonOptions = showSeasonPicker
      ? availableSeasons
          .filter((option) =>
            option.types.some(
              (type) => String(type.id) === "2" && type.hasStandings,
            ),
          )
          .map((option) => ({
            label: option.displayName,
            value: String(option.year),
          }))
      : [];
    const selectedYear = year ?? (season == null ? undefined : String(season));
    if (
      seasonOptions.length &&
      selectedYear &&
      !seasonOptions.some((option) => option.value === selectedYear)
    ) {
      seasonOptions.unshift({ label: selectedYear, value: selectedYear });
    }

    return (
      <ConferenceStandingsList
        league={league}
        conferences={conferences}
        loading={conferencesLoading}
        refreshing={ConferencesRefreshing}
        error={conferencesError}
        onRefresh={refresh}
        seasonPicker={
          seasonOptions.length
            ? {
                options: seasonOptions,
                selectedValue: selectedYear,
                onSelect: setYear,
              }
            : undefined
        }
      />
    );
  }

  return league === "cb" || league === "sb" ? (
    <CBStandingsList league={league} />
  ) : (
    <Rankings league={league} />
  );
}
