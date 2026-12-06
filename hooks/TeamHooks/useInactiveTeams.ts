import { useCallback, useEffect, useState } from "react";
import { apiClient } from "utils/apiClient";

export function useInactiveTeams() {
  const [keys, setKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(
    () => setGeneration((current) => current + 1),
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const { data } = await apiClient.get<{ keys: string[] }>(
          "/api/teams/inactive",
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) setKeys(new Set(data.keys));
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error
              : new Error("Unable to load inactive teams."),
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) return load();
    });
    return () => controller.abort();
  }, [generation]);

  return { keys, loading, error, refresh };
}
