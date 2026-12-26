import { apiClient } from "utils/apiClient";

type TeamDirectoryPage<T> = {
  teams: T[];
  league: string;
  count?: number;
  pagination?: { total: number; totalPages: number };
};

export async function getTeamDirectoryPage<T>(
  league: string,
  params: { page?: number; limit?: number },
  signal?: AbortSignal,
): Promise<TeamDirectoryPage<T>> {
  const { data } = await apiClient.get<TeamDirectoryPage<T>>(
    `/api/teams/${encodeURIComponent(league)}`,
    { params, signal },
  );
  return data;
}

export async function getTeamDirectory<T>(
  league: string,
  signal: AbortSignal,
): Promise<T[]> {
  const limit = 100;
  const teams: T[] = [];
  let page = 1;
  let totalPages: number;

  do {
    const data = await getTeamDirectoryPage<T>(league, { page, limit }, signal);
    teams.push(...data.teams);
    totalPages = data.pagination?.totalPages ?? 1;
    page += 1;
  } while (page <= totalPages);

  return teams;
}
