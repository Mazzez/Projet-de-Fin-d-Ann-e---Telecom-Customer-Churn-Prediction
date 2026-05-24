// =====================================================================
// useApi — hook générique pour les appels GET au backend
// =====================================================================
//
// Pattern minimal sans dépendance externe (pas de react-query) :
// - loading/error/data
// - refetch
// - abort automatique sur démontage ou changement de deps
// - mise en cache simple via une key d'identité (deps[])
//
// Pour des besoins plus avancés (mutations optimistes, cache cross-component,
// suspense), migrer vers @tanstack/react-query est un changement minimal.
// =====================================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/api/client";

export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | Error | null;
  refetch: () => void;
}

export function useApi<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: ReadonlyArray<unknown> = [],
): UseApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | Error | null>(null);
  const [tick, setTick] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    const ctrl = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcherRef
      .current(ctrl.signal)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (cancelled || ctrl.signal.aborted) return;
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err as Error);
        setLoading(false);
      });

    return () => {
      cancelled = true;
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { data, loading, error, refetch };
}

// ------------------------------------------------------------------
// useMutation — POST/PUT/DELETE avec onSuccess
// ------------------------------------------------------------------
export interface UseMutationState<TArgs, TResult> {
  mutate: (args: TArgs) => Promise<TResult>;
  loading: boolean;
  error: ApiError | Error | null;
  data: TResult | null;
  reset: () => void;
}

export function useMutation<TArgs, TResult>(
  mutator: (args: TArgs, signal: AbortSignal) => Promise<TResult>,
): UseMutationState<TArgs, TResult> {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | Error | null>(null);
  const [data, setData] = useState<TResult | null>(null);
  const mutatorRef = useRef(mutator);
  mutatorRef.current = mutator;

  const mutate = useCallback(async (args: TArgs): Promise<TResult> => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    try {
      const result = await mutatorRef.current(args, ctrl.signal);
      setData(result);
      return result;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return { mutate, loading, error, data, reset };
}
