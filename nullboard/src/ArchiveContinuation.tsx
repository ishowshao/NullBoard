import React from 'react';
import { previousDailyDates } from './daily';
import { useDailyClock } from './useDailyClock';

export default function ArchiveContinuation({ completedDate, bests, onStart }: {
  completedDate: string;
  bests: Readonly<Record<string, number>>;
  onStart: (date: string) => void;
}) {
  const [today] = useDailyClock();
  const next = previousDailyDates(today).find(day => day !== completedDate && bests[day] === undefined);
  if (!next) return <p className="game-score">本次打开页面，七份补班档案都已清空。</p>;
  return <>
    <button className="game-next" aria-describedby="archive-continuation-note" onClick={() => onStart(next)}>
      继续补班 · {next} →
    </button>
    <p id="archive-continuation-note">接着玩最近一份还没清空的六步档案；只看本次页面纪录，不改本机存档。</p>
  </>;
}
