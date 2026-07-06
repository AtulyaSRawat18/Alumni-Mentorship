import { useCallback, useEffect, useState } from 'react';

export function useAsync(factory, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const run = useCallback(async () => {
    setLoading(true); setError(null);
    try { const result = await factory(); setData(result); return result; }
    catch (err) { setError(err); throw err; }
    finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
  useEffect(() => { run().catch(() => {}); }, [run]);
  return { data, loading, error, reload: run, setData };
}
