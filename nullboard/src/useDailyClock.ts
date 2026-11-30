import { useCallback, useEffect, useState } from 'react';
import { dailyDate } from './daily';

export function useDailyClock() {
  const [date, setDate] = useState(dailyDate);
  const refresh = useCallback(() => {
    const current = dailyDate();
    setDate(current);
    return current;
  }, []);
  useEffect(() => {
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [refresh]);
  return [date, refresh] as const;
}
