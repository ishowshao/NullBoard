import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import App from './App';
import Committee from './Committee';
import LastTicket from './LastTicket';
import QueueLimit from './QueueLimit';
import DepartmentShift from './DepartmentShift';
import AlternatingShift from './AlternatingShift';
import DualLedger from './DualLedger';
import ArchivePairs, { ArchiveMode } from './ArchivePairs';
import ChallengeDesk from './ChallengeDesk';
import ApprovalRoute from './ApprovalRoute';
import GameSave from './GameSave';
import DailyChallenge from './DailyChallenge';
import DiagonalPrediction from './DiagonalPrediction';
import ArchiveContinuation from './ArchiveContinuation';
import { dailyBoard, dailyChallengeUrl, dailyPaperText, sharedDailyDate } from './daily';
import { GameSnapshot } from './gameSave';
import { adjacentCell, copyAllRules, initialBoard, levels, overtimeBoard, SIZE, standardRules } from './game';
import { auditBoard, busyBoard, diagonalBoard, diagonalRules, isAuditBoard, isBusyBoard, isSingleRowBoard, isStampBoard, singleRowBoard, stampBoard } from './diagonal';
import { fixedChallengeUrls, sharedFixedChallenge } from './stampShare';
import './game.css';

function moveLabel(index: number) {
  return `第 ${Math.floor(index / SIZE) + 1} 行第 ${index % SIZE + 1} 列`;
}

function auditGroup(index: number) {
  return (Math.floor(index / SIZE) + index % SIZE) % 2;
}

type PracticeReturnPoint = {
  game: GameSnapshot;
  future: boolean[][];
  showDistance: boolean;
  preview: number | null;
  referenceMove: number | null;
  limited: boolean;
};

export default function Game() {
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const boardPanel = useRef<HTMLElement>(null);
  const practicePanel = useRef<HTMLDetailsElement>(null);
  const dailyHeading = useRef<HTMLHeadingElement>(null);
  const saveHeading = useRef<HTMLHeadingElement>(null);
  const [museum, setMuseum] = useState(false);
  const museumEntrance = useRef<HTMLButtonElement>(null);
  const museumExit = useRef<HTMLButtonElement>(null);
  const visitedMuseum = useRef(false);
  const [level, setLevel] = useState(0);
  const [board, setBoard] = useState(() => initialBoard(0));
  const [hint, setHint] = useState<number | null>(null);
  const [history, setHistory] = useState<boolean[][]>([]);
  const [future, setFuture] = useState<boolean[][]>([]);
  const [overtime, setOvertime] = useState<boolean[] | null>(null);
  const [challenging, setChallenging] = useState(false);
  const [copyAll, setCopyAll] = useState(false);
  const [diagonal, setDiagonal] = useState(false);
  const [claimedDate, setClaimedDate] = useState<string>();
  const [dailyBests, setDailyBests] = useState<Record<string, number>>({});
  const [archiveClears, setArchiveClears] = useState<ArchiveMode[]>([]);
  function recordArchiveClear(mode: ArchiveMode) {
    setArchiveClears(cleared => cleared.includes(mode) ? cleared : [...cleared, mode]);
  }
  const [sharedDate, setSharedDate] = useState(() => sharedDailyDate(window.location.search));
  const [fixedInvitation, setFixedInvitation] = useState(() =>
    sharedDate ? undefined : sharedFixedChallenge(window.location.search));
  const invitesQueue = fixedInvitation === 'queue';
  const invitesDepartment = fixedInvitation === 'department';
  const invitesAlternating = fixedInvitation === 'alternating';
  const invitesDual = fixedInvitation === 'ledger';
  const invitesPairs = fixedInvitation === 'pairs';
  const invitesRoute = fixedInvitation === 'route';
  const invitesAudit = fixedInvitation === 'audit';
  const invitationName = invitesAudit ? '全局审计' : '公章作废';
  const [auditMarks, setAuditMarks] = useState(false);
  const [rehearsing, setRehearsing] = useState(false);
  const [showDistance, setShowDistance] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [referenceMove, setReferenceMove] = useState<number | null>(null);
  const [limited, setLimited] = useState(false);
  const [practiceReturn, setPracticeReturn] = useState<PracticeReturnPoint | null>(null);
  const focusBoard = useRef(false);
  const result = useRef<HTMLDivElement | null>(null);
  const focusResult = useRef(false);
  const undoButton = useRef<HTMLButtonElement>(null);
  const redoButton = useRef<HTMLButtonElement>(null);
  const focusHintPreview = useRef(false);
  const rehearsalSummary = useRef<HTMLParagraphElement>(null);
  const historyFocus = useRef<{ from: HTMLButtonElement; to: 'undo' | 'redo' } | null>(null);
  const remaining = board.filter(Boolean).length;
  const won = remaining === 0;
  const final = level === levels.length - 1;
  const rules = diagonal ? diagonalRules : copyAll ? copyAllRules : standardRules;
  const stamp = diagonal && overtime !== null && isStampBoard(overtime);
  const audit = diagonal && overtime !== null && isAuditBoard(overtime);
  const singleRow = diagonal && overtime !== null && isSingleRowBoard(overtime);
  const busy = diagonal && overtime !== null && isBusyBoard(overtime);
  const stepLimit = 2;
  const budget = busy && limited;
  const exhausted = budget && history.length >= stepLimit;
  const stopped = won || exhausted;
  const canGroup = audit || singleRow;
  const showAuditMarks = canGroup && auditMarks;
  const auditA = showAuditMarks ? board.filter((active, index) => active && auditGroup(index) === 0).length : 0;
  const bonusName = stamp ? '公章作废' : audit ? '全局审计' : singleRow ? '只剩一行' : busy ? '越忙越快' : diagonal ? '斜向会签' : copyAll ? '全员抄送' : '临时加班';
  const influence = diagonal ? '穿过它的两条斜线（交点只翻一次）' : copyAll ? '整行和整列（交点只翻一次）' : '它和上下左右的格子';
  const optimal = rules.solve(overtime ?? initialBoard(level))?.length;
  const previewBoard = preview === null ? null : rules.toggle(board, preview);
  const distance = showDistance && previewBoard ? rules.solve(board)?.length : undefined;
  const nextDistance = showDistance && previewBoard ? rules.solve(previewBoard)?.length : undefined;
  const referenceBoard = referenceMove === null ? null : rules.toggle(board, referenceMove);
  const referenceDistance = showDistance && referenceBoard ? rules.solve(referenceBoard)?.length : undefined;
  const currentGame: GameSnapshot = { level, board, history, overtime, copyAll, challenging, rehearsing, claimedDate, ...(diagonal ? { diagonal: true } : {}) };
  const dailyBest = claimedDate ? dailyBests[claimedDate] : undefined;
  useEffect(() => {
    if (museum) {
      visitedMuseum.current = true;
      museumExit.current?.focus();
    } else if (visitedMuseum.current) {
      museumEntrance.current?.focus();
    }
  }, [museum]);
  useEffect(() => {
    if (focusBoard.current) { cells.current[0]?.focus(); focusBoard.current = false; }
    if (focusResult.current) { result.current?.focus(); focusResult.current = false; }
  }, [board, practiceReturn]);
  useLayoutEffect(() => {
    const handoff = historyFocus.current;
    historyFocus.current = null;
    if (!handoff || (document.activeElement !== handoff.from && document.activeElement !== document.body)) return;
    const target = handoff.to === 'undo' ? undoButton.current : redoButton.current;
    if (target && !target.disabled) target.focus();
  }, [history.length, future.length]);
  useEffect(() => {
    if (!claimedDate || !won) return;
    const moves = history.length;
    setDailyBests(previous => previous[claimedDate] !== undefined && previous[claimedDate] <= moves
      ? previous : { ...previous, [claimedDate]: moves });
  }, [claimedDate, history.length, won]);
  useLayoutEffect(() => {
    if (focusHintPreview.current && preview !== null) {
      focusHintPreview.current = false;
      // Focus the preview, not Execute: a repeated Enter must not play the suggested move.
      rehearsalSummary.current?.focus();
    }
  }, [hint, preview]);
  function clearRehearsal() {
    setPreview(null);
    setReferenceMove(null);
  }
  function resetBoard(nextBoard: boolean[]) {
    setBoard(nextBoard); setHistory([]); setFuture([]); setHint(null); clearRehearsal(); focusBoard.current = true;
  }
  function startDaily(date: string) {
    setLimited(false);
    setAuditMarks(false);
    setPracticeReturn(null);
    const next = dailyBoard(date);
    setClaimedDate(date);
    setLevel(levels.length - 1); setCopyAll(true); setDiagonal(false); setChallenging(true);
    setOvertime(next); resetBoard(next);
  }
  function play(index: number) {
    if (stopped) return false;
    const next = rules.toggle(board, index);
    const clearsBoard = !next.some(Boolean);
    const endsAttempt = clearsBoard || (budget && history.length + 1 >= stepLimit);
    focusResult.current = endsAttempt;
    setFuture([]); setHistory([...history, board]); setBoard(next); setHint(null); clearRehearsal();
    return endsAttempt;
  }
  function undo(trigger: HTMLButtonElement) {
    if (history.length === 1 && document.activeElement === trigger) {
      historyFocus.current = { from: trigger, to: 'redo' };
    }
    setFuture([...future, board]); setBoard(history[history.length - 1]);
    setHistory(history.slice(0, -1)); setHint(null); clearRehearsal();
  }
  function redo(trigger: HTMLButtonElement) {
    if (exhausted) return;
    const next = future[future.length - 1];
    const clearsBoard = !next.some(Boolean);
    const endsAttempt = clearsBoard || (budget && history.length + 1 >= stepLimit);
    // A completed attempt announces the result instead of moving to Undo.
    if (!endsAttempt && future.length === 1 && document.activeElement === trigger) {
      historyFocus.current = { from: trigger, to: 'undo' };
    }
    setHistory([...history, board]); setBoard(next); setFuture(future.slice(0, -1));
    setHint(null); clearRehearsal(); focusResult.current = endsAttempt;
  }
  function restart(next = level) {
    setLimited(false);
    setAuditMarks(false);
    setPracticeReturn(null);
    setClaimedDate(undefined);
    setLevel(next); setOvertime(null); setCopyAll(false); setDiagonal(false); resetBoard(initialBoard(next));
  }
  function drawOvertime(mode: 'standard' | 'copy' | 'diagonal', hard = challenging) {
    if (mode !== 'diagonal') setPracticeReturn(null);
    const next = mode === 'diagonal' ? diagonalBoard(overtime, hard)
      : overtimeBoard(overtime, Math.random, mode === 'copy' ? copyAllRules : standardRules, hard);
    loadOvertime(mode, next);
  }
  function loadOvertime(mode: 'standard' | 'copy' | 'diagonal', next: boolean[]) {
    setLimited(false);
    setAuditMarks(false);
    setClaimedDate(undefined);
    setCopyAll(mode === 'copy'); setDiagonal(mode === 'diagonal'); setOvertime(next); resetBoard(next);
  }
  function startDiagonalPractice(hard: boolean, fixedBoard?: boolean[], withBudget = false) {
    if (!practiceReturn) setPracticeReturn({ game: currentGame, future, showDistance, preview, referenceMove, limited });
    if (practicePanel.current) practicePanel.current.open = false;
    setLevel(levels.length - 1); setChallenging(hard);
    if (fixedBoard) { loadOvertime('diagonal', fixedBoard); setLimited(withBudget); }
    else drawOvertime('diagonal', hard);
  }
  function exitDiagonalPractice() {
    if (!practiceReturn) return;
    restoreGame(practiceReturn.game, practiceReturn.future);
    setLimited(practiceReturn.limited);
    setShowDistance(practiceReturn.showDistance);
    setPreview(practiceReturn.preview);
    setReferenceMove(practiceReturn.referenceMove);
  }
  function restoreGame(saved: GameSnapshot, redoHistory: boolean[][] = []) {
    setLimited(false);
    setAuditMarks(false);
    setPracticeReturn(null);
    setClaimedDate(saved.claimedDate);
    setFuture(redoHistory); setLevel(saved.level); setBoard(saved.board); setHistory(saved.history); setOvertime(saved.overtime);
    setCopyAll(saved.copyAll); setDiagonal(saved.diagonal === true); setChallenging(saved.challenging); setRehearsing(saved.rehearsing);
    setHint(null); clearRehearsal();
    focusResult.current = !saved.board.some(Boolean); focusBoard.current = !focusResult.current;
  }
  if (museum) return <><div className="museum-return"><button ref={museumExit} onClick={() => setMuseum(false)}>← 返回清空待办局 · 保留本局</button></div><App /></>;
  return (
    <main className="null-game">
      <div className="game-wrap">
        <header className="game-header"><a href="https://github.com/ishowshao/NullBoard" target="_blank" rel="noopener noreferrer">NULLBOARD ↗ <span className="sr-only">GitHub 源码，新标签页打开</span></a><span>实验 001 / 静态但不无聊</span></header>
        <section className="game-intro" aria-labelledby="game-title">
          <p className="game-eyebrow">DEPARTMENT OF NOTHING</p>
          <h1 id="game-title">清空<span>待办局</span><i aria-hidden="true">∅</i></h1>
          <p className="game-subtitle">努力工作，直到所有工作都不存在。</p>
          <button className="game-daily-shortcut" onClick={() => dailyHeading.current?.focus()}>查看今日派单 · 6 步挑战 ↓</button>
          <ChallengeDesk />
          <details id="challenge-diagonal" ref={practicePanel} className="game-practice" aria-labelledby="practice-toggle">
            <summary id="practice-toggle">斜向会签练习 · 无需通关</summary>
            <p id="practice-warning">一次翻转两条完整斜线，交点只翻一次。可随时回到原棋盘，继续比较刚才的两步；刷新会清除返回点，不会覆盖本机存档。</p>
            <div className="practice-actions">
              <button aria-describedby="practice-warning" onClick={() => startDiagonalPractice(false)}>抽斜线练习 · 3–4 步</button>
              <button aria-describedby="practice-warning" onClick={() => startDiagonalPractice(true)}>抽斜线挑战 · 5–6 步</button>
              <button aria-describedby="practice-warning" onClick={() => startDiagonalPractice(false, stampBoard())}>公章作废 · 固定 4 步题</button>
              <button aria-describedby="practice-warning" onClick={() => startDiagonalPractice(true, auditBoard())}>全局审计 · 固定 6 步题</button>
              <button aria-describedby="practice-warning" onClick={() => startDiagonalPractice(true, singleRowBoard())}>只剩一行 · 固定 6 步题</button>
              <button aria-describedby="practice-warning" onClick={() => startDiagonalPractice(false, busyBoard())}>越忙越快 · 固定 2 步题</button>
              <button aria-describedby="practice-warning" onClick={() => startDiagonalPractice(false, busyBoard(), true)}>越忙越快 · 两步限额</button>
              <button onClick={() => saveHeading.current?.focus()}>先去留档 ↓</button>
            </div>
            <DiagonalPrediction onStart={() => startDiagonalPractice(true, singleRowBoard())} />
            <details className="game-receipt game-stamp-invite">
              <summary>邀请朋友玩「公章作废」</summary>
              <label htmlFor="stamp-invite-url">同题链接（手动复制，不用先通关）</label>
              <textarea id="stamp-invite-url" rows={2} readOnly value={fixedChallengeUrls.stamp}
                onFocus={event => event.currentTarget.select()} />
              <p>朋友打开链接后，点「开始公章作废」才会换到同一张棋盘。</p>
            </details>
            <details className="game-receipt game-stamp-invite">
              <summary>邀请朋友玩「全局审计」</summary>
              <label htmlFor="audit-invite-url">全局审计同题链接（手动复制）</label>
              <textarea id="audit-invite-url" rows={2} readOnly value={fixedChallengeUrls.audit}
                onFocus={event => event.currentTarget.select()} />
              <p>朋友打开链接后，点「开始全局审计」才会接手同样的 16 项待办。</p>
            </details>
          </details>
        </section>
        {sharedDate && <section className="game-daily" aria-labelledby="shared-daily-title">
          <div><h2 id="shared-daily-title">同题挑战 · {sharedDate}</h2>
            <p id="shared-daily-warning">你收到了一份「全员抄送」：整行整列翻转，最少 6 步。领取才会替换当前棋盘，不影响本机存档。</p></div>
          <button aria-describedby="shared-daily-warning" onClick={() => {
            startDaily(sharedDate); setSharedDate(undefined);
          }}>领取同一份待办 →</button>
        </section>}
        {invitesQueue && <QueueLimit invited />}
        {invitesDepartment && <DepartmentShift invited />}
        {invitesAlternating && <AlternatingShift invited />}
        {invitesDual && <DualLedger invited />}
        {invitesPairs && <ArchivePairs invited cleared={archiveClears} onClear={recordArchiveClear} />}
        {invitesRoute && <ApprovalRoute invited />}
        {fixedInvitation && !invitesRoute && !invitesQueue && !invitesDepartment && !invitesAlternating && !invitesDual && !invitesPairs && <section className="game-daily" aria-labelledby="shared-fixed-title">
          <div><h2 id="shared-fixed-title">同题挑战 · {invitationName}</h2>
            <p id="shared-fixed-warning">{invitesAudit
              ? '16 项待办全部亮起，用斜向会签最少 6 步清空。'
              : '用斜向会签消掉印章形的待办，最少 4 步。'}开始后可返回原棋盘，不覆盖本机存档。</p></div>
          <button aria-describedby="shared-fixed-warning" onClick={() => {
            startDiagonalPractice(invitesAudit, invitesAudit ? auditBoard() : stampBoard()); setFixedInvitation(undefined);
          }}>开始{invitationName} →</button>
        </section>}
        <div className="game-layout">
          <section ref={boardPanel} tabIndex={-1} className="game-board-panel" aria-label="待办棋盘">
            <div className="game-board-top"><span>{overtime ? `番外 · ${bonusName}` : `第 ${level + 1} / ${levels.length} 关 · ${levels[level].name}`}</span><span>剩余 <strong>{remaining}</strong></span></div>
            {claimedDate && <p className="game-rule">本局派单日期：{claimedDate}（UTC+8）</p>}
            <p id="board-help" className="game-rule">{rehearsing ? `演练中：点击格子预览${influence}的翻转，选好后按「执行这一步」。方向键移动，空格或回车选择演练位置。` : `点击任意格子，翻转${influence}。让所有格子变成「空」，即可下班。键盘方向键移动，空格或回车翻转。`}</p>
            {canGroup && <div className="audit-groups">
              <label><input type="checkbox" checked={showAuditMarks} onChange={event => setAuditMarks(event.target.checked)} /> 分组审计</label>
              {showAuditMarks && <p role="status" aria-atomic="true">A 组剩 {auditA} 项 · B 组剩 {remaining - auditA} 项</p>}
            </div>}
            <div className="task-grid" aria-describedby="board-help rehearsal-help">
              {board.map((active, index) => {
                const changes = previewBoard !== null && previewBoard[index] !== active;
                const group = showAuditMarks ? (auditGroup(index) === 0 ? 'A' : 'B') : null;
                return <button key={index} ref={el => { cells.current[index] = el; }} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); cells.current[adjacentCell(index, event.key)]?.focus(); } }} className={`task-cell ${active ? 'task-active' : ''} ${hint === index ? 'task-hint' : ''} ${changes ? 'task-preview' : ''} ${preview === index ? 'task-preview-origin' : ''}`} aria-label={`第${Math.floor(index / SIZE) + 1}行第${index % SIZE + 1}列：${active ? '待办' : '空'}${hint === index ? '，建议点击' : ''}${changes ? `，演练后：${active ? '空' : '待办'}` : ''}${preview === index ? '，演练起点' : ''}${group ? `，${group} 组` : ''}`} aria-pressed={active} disabled={stopped} onClick={() => { if (rehearsing) { setPreview(index); setHint(null); } else play(index); }}><span aria-hidden="true">{preview === index ? '◎' : active ? '▣' : '·'}</span><small>{changes ? (active ? '待办→空' : '空→待办') : active ? '待办' : '空'}</small>{group && <i className="audit-mark" aria-hidden="true">{group}</i>}</button>;
              })}
            </div>
            {budget && <p className="hint-message">本轮还可走 {Math.max(0, stepLimit - history.length)} 步，撤销退回一步额度。</p>}
            <div className="game-controls"><span>已操作 <strong>{history.length}</strong> 次</span>
              <button ref={undoButton} disabled={!history.length} onClick={event => undo(event.currentTarget)}>撤销</button>
              <button ref={redoButton} disabled={!future.length || exhausted} onClick={event => redo(event.currentTarget)}>重做</button>
              <button disabled={stopped} onClick={() => { setHint(rules.solve(board)?.[0] ?? null); setPreview(null); }}>求助同事</button>
              <button onClick={() => resetBoard((overtime ?? initialBoard(level)).slice())}>重开本关</button>
            </div>
            {claimedDate && overtime && <details key={claimedDate} className="game-receipt game-paper">
              <summary>抄到纸上</summary>
              <label htmlFor="game-paper-text">这是本题的起始棋盘。可抄进本子，也可点按或 Tab 选中文字后手动复制。</label>
              <textarea id="game-paper-text" aria-label="纸上棋盘文案" readOnly rows={12} onFocus={event => event.currentTarget.select()}
                value={dailyPaperText(claimedDate, overtime)} />
            </details>}
            {practiceReturn && <button className="game-return" onClick={exitDiagonalPractice}>结束练习，返回原棋盘</button>}
            <p className="hint-message" role="status">{hint !== null ? `同事建议：点击第 ${Math.floor(hint / SIZE) + 1} 行第 ${hint % SIZE + 1} 列。` : '卡住了？可以请同事指点一步。'}</p>
            {hint !== null && <button className="hint-preview" onClick={() => {
              focusHintPreview.current = true;
              setRehearsing(true); setPreview(hint); setHint(null);
            }}>演练建议一步</button>}
            <div className="game-rehearsal">
              <button aria-pressed={rehearsing} disabled={stopped} onClick={() => { setRehearsing(!rehearsing); clearRehearsal(); setHint(null); }}>演练模式</button>
              <p id="rehearsal-help">{rehearsing ? '预览不计步。可记下一步作对照，再选另一格比较，两步都不会自动执行。' : '怕越忙越乱？开启演练，先看一步会发生什么。'}</p>
              {rehearsing && !stopped && <label className="rehearsal-distance"><input type="checkbox" checked={showDistance} onChange={event => setShowDistance(event.target.checked)} /> 显示最少还要几步</label>}
              <p ref={rehearsalSummary} className="rehearsal-status" role="status" aria-atomic="true" tabIndex={-1}>
                {previewBoard && preview !== null ? `演练${moveLabel(preview)}：待办 ${remaining} → ${previewBoard.filter(Boolean).length} 项。${distance !== undefined && nextDistance !== undefined ? `最少还需 ${distance} → ${nextDistance} 步（走出这一步后）。` : ''}${previewBoard.some(Boolean) ? '这只是预览，待办尚未改变。' : '执行这一步即可下班！'}` : rehearsing && !stopped ? '点击棋盘选一步，◎ 标记演练起点。' : ''}
                {referenceMove !== null && referenceBoard && <span className="rehearsal-reference">
                  {`对照步（${moveLabel(referenceMove)}）：剩 ${referenceBoard.filter(Boolean).length} 项待办${referenceDistance === undefined ? '' : `，最少还需 ${referenceDistance} 步`}。${preview === null || preview === referenceMove ? '再选另一格比较。' : '两步各自从当前棋盘试走。'}`}
                </span>}
              </p>
              {rehearsing && !stopped && <div className="rehearsal-actions">
                <button disabled={preview === null} onClick={() => { if (preview !== null) { const index = preview; if (!play(index)) cells.current[index]?.focus(); } }}>执行这一步</button>
                <button disabled={preview === null && referenceMove === null} onClick={() => { const index = preview ?? referenceMove; clearRehearsal(); if (index !== null) cells.current[index]?.focus(); }}>取消演练</button>
                <button disabled={preview === null} onClick={() => { if (preview !== null) { setReferenceMove(preview); cells.current[preview]?.focus(); } }}>记为对照步</button>
              </div>}
            </div>
          </section>
          <aside className="game-notes">
            <div className="game-stamp" aria-hidden="true">{won ? '准予下班' : '正在假装忙碌'}</div>
            <h2>今日工作指示</h2><p>{stamp ? '这枚章盖得太正，现以四步撤销。用斜向会签清空这圈待办，最少 4 步。' : audit ? '审计发现十六格都在假装忙。斜向翻转，最少六步可全部销账。' : singleRow ? '领导说只剩一行，很快就能下班。实际上只有 4 项待办，却要至少 6 步才能清空。' : busy ? '四项待办，两步就能下班。主管只看待办数，你可以不听。' : overtime ? (diagonal ? `这份申请不走直线。两条斜线会签，翻转格数随位置而变。每份都可解，最少 ${(optimal ?? 0) >= 5 ? '5–6' : '3–4'} 步。` : copyAll ? `回复一人，抄送全行全列。七个同事一起忙，也能一起消失。规则已改变，每份都可解，最少 ${claimedDate && optimal !== undefined ? optimal : (optimal ?? 0) >= 5 ? '5–6' : '3–4'} 步。` : `本来可以下班了。你自愿抽了一份随机待办，办公室对此深表遗憾。每份都可解，最少 ${(optimal ?? 0) >= 5 ? '5–6' : '3–4'} 步。`) : levels[level].memo}</p>
            {singleRow && !won && <details className="game-audit-clue"><summary>只剩一行 · 思路提示</summary><p>开局没有一步能让待办变少。试着开启「演练模式」和「显示最少还要几步」：有些走法会让待办变多，却让你离清空更近。</p></details>}
            {busy && !won && <details className="game-audit-clue"><summary>越忙越快 · 思路提示</summary><p>待办变少，不一定离下班更近。用「演练模式」比较一步之后的待办数和最少剩余步数，不用真的走。</p></details>}
            {audit && !won && <details className="game-audit-clue"><summary>审计思路提示</summary><p>把棋盘想成黑白相间的棋盘：斜线上的格子与起点同色，两种颜色可以分开考虑。开启棋盘上方的「分组审计」，就能用 A／B 标记看清哪一组还没清空。</p></details>}
            <ul><li>亮格是待办，暗格是虚无。</li><li>{diagonal ? '空格也能点，隔着格子的斜线同事也受影响。' : copyAll ? '空格也能点，一次翻转七格。' : '空格也能点，邻居也会变。'}</li><li>无倒计时，可无限撤销。</li></ul>
            <div ref={result} tabIndex={-1} className="game-result" role="status" aria-atomic="true">{won ? (overtime ? `${diagonal || copyAll ? bonusName : '临时待办'}已清空！${history.length} 次操作后，你再次获得了下班资格。` : final ? `全部 ${levels.length} 关通关！你用 ${history.length} 次操作完成最后一关。获封「首席虚无官」。` : `本关已清空！你用 ${history.length} 次操作，成功创造了零价值。`) : exhausted ? `两步额度用完了，还剩 ${remaining} 项待办。撤销一步或重开本关。` : `还有 ${remaining} 项待办。真实产出：始终为 0。`}</div>
            {won && optimal !== undefined && <p className="game-score" role="status">{history.length === optimal ? `完美摸鱼：${optimal} 步，已达到本关最少步数！` : `本关最少 ${optimal} 步，你用了 ${history.length} 步。重开试试更快下班？`} 提示可用，撤销不计入步数。</p>}
            {dailyBest !== undefined && <p className="game-score">本次打开页面的同题纪录：{dailyBest} 步。{won && history.length > dailyBest ? `这次比纪录多 ${history.length - dailyBest} 步。` : !won ? '试试少做几步，早点下班。' : ''}</p>}
            {won && claimedDate && optimal !== undefined && <details className="game-receipt">
              <summary>分享下班回执</summary>
              <label htmlFor="game-receipt">点按或 Tab 选中文字，再手动复制；不会自动发布。</label>
              <textarea id="game-receipt" aria-label="下班回执文案" readOnly rows={4} onFocus={event => event.currentTarget.select()}
                value={`NullBoard · 下班回执\n${claimedDate} 全员抄送（UTC+8）｜${history.length} 步下班，最少 ${optimal} 步\n${dailyChallengeUrl(claimedDate)}`} />
            </details>}
            {won && stamp && optimal !== undefined && <details className="game-receipt">
              <summary>分享作废回执</summary>
              <label htmlFor="stamp-receipt">点按或 Tab 选中文字，再手动复制；不会自动发布。</label>
              <textarea id="stamp-receipt" readOnly rows={4} onFocus={event => event.currentTarget.select()}
                value={`NullBoard · 公章作废\n我用了 ${history.length} 步，最少 ${optimal} 步。轮到你让它作废了。\n${fixedChallengeUrls.stamp}`} />
            </details>}
            {won && audit && optimal !== undefined && <details className="game-receipt">
              <summary>分享审计回执</summary>
              <label htmlFor="audit-receipt">审计回执文案（手动复制，不会自动发布）</label>
              <textarea id="audit-receipt" readOnly rows={4} onFocus={event => event.currentTarget.select()}
                value={`NullBoard · 全局审计\n16 项待办全部销账，用了 ${history.length} 步，最少 ${optimal} 步。\n${fixedChallengeUrls.audit}`} />
            </details>}
            {won && claimedDate && <ArchiveContinuation completedDate={claimedDate} bests={dailyBests} onStart={startDaily} />}
            {won && final && <fieldset className="game-difficulty"><legend>下一份工作量</legend><label><input type="radio" name="difficulty" checked={!challenging} onChange={() => setChallenging(false)} /> 轻松摸鱼 · 3–4 步</label><label><input type="radio" name="difficulty" checked={challenging} onChange={() => setChallenging(true)} /> 硬核加班 · 5–6 步</label><p>选择后抽题生效；不改变刚完成的棋盘。</p></fieldset>}
            {won && final && <button className="game-next" onClick={() => drawOvertime('standard')}>{overtime && !copyAll && !diagonal ? '再抽一份临时待办' : '抽一份临时待办'} →</button>}
            {won && final && <button className="game-return" onClick={() => drawOvertime('copy')}>{copyAll ? '再抽一份全员抄送' : '挑战全员抄送：整行整列翻转'} →</button>}
            {won && final && <button className="game-return" onClick={() => drawOvertime('diagonal')}>{diagonal ? '再抽一份斜向会签' : '挑战斜向会签：翻转两条斜线'} →</button>}
            {(won || overtime) && <button className={overtime ? 'game-return' : 'game-next'} onClick={() => restart(final ? 0 : level + 1)}>{final ? '重新入职' : '下一关：更多无用之事'} →</button>}
          </aside>
        </div>
        <DailyChallenge onStart={startDaily} headingRef={dailyHeading} onBackToBoard={() => boardPanel.current?.focus()} onGoToSave={() => saveHeading.current?.focus()} />
        <button className="game-daily-shortcut" onClick={() => document.getElementById('challenge-desk-title')?.focus()}>返回番外调度台 ↑</button>
        <Committee />
        <LastTicket showQueue={!invitesQueue} />
        {!invitesDepartment && <DepartmentShift />}
        {!invitesAlternating && <AlternatingShift />}
        {!invitesDual && <DualLedger />}
        {!invitesPairs && <ArchivePairs cleared={archiveClears} onClear={recordArchiveClear} />}
        {!invitesRoute && <ApprovalRoute />}
        <GameSave game={currentGame} onRestore={saved => restoreGame(saved)} headingRef={saveHeading} onGoToDaily={() => dailyHeading.current?.focus()} />
        <footer className="game-footer"><p>不上传、不产生绩效。刷新从第一关开始，可手动读取本机存档。</p><button ref={museumEntrance} onClick={() => setMuseum(true)}>参观旧版无用工具博物馆 →</button><span>更新 · 2026.12.30</span></footer>
      </div>
    </main>
  );
}
