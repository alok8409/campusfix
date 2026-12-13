import { useCallback, useEffect, useState } from "react";
import { http } from "../services/api";

export function useApi(url, params, { poll } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const key = JSON.stringify([url, params]);
  const load = useCallback(async (signal) => {
    try {
      const data = await http.get(url, { params, signal });
      setState({ data, error: null, loading: false, key });
    } catch (e) {
      if (!signal?.aborted) setState((s) => ({ data: s.key === key ? s.data : null, error: e.message, loading: false, key }));
    }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    const timer = poll && setInterval(() => load(controller.signal), poll);
    return () => { controller.abort(); clearInterval(timer); };
  }, [load, poll]);

  const stale = state.key !== key;
  return { data: stale ? null : state.data, error: stale ? null : state.error, loading: stale || state.loading, reload: () => load() };
}
