import { type RefObject, useEffect, useRef, useState } from 'react';
import { fmt, globalTime, total } from '@/lib/timeline';
import type { Chapter } from '@/types';
import type { Player } from './usePlayer';

const typing = (t: EventTarget | null): boolean => {
  if (!(t instanceof Element)) return false;
  return (
    t.tagName === 'INPUT' ||
    t.tagName === 'TEXTAREA' ||
    t.tagName === 'DIALOG' ||
    t.closest('dialog') !== null ||
    (t as HTMLElement).isContentEditable === true
  );
};

export function Controls({
  player,
  chapters,
  captionsOn,
  onToggleCaptions,
  fullscreenTarget,
}: {
  player: Player;
  chapters: Chapter[];
  captionsOn: boolean;
  onToggleCaptions: () => void;
  /** The element shown full screen: the stage and these controls, so the captions and the buttons stay visible. */
  fullscreenTarget?: RefObject<HTMLElement | null>;
}) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void fullscreenTarget?.current?.requestFullscreen?.().catch(() => {});
  };
  const latest = useRef({ player, onToggleCaptions, toggleFull });
  latest.current = { player, onToggleCaptions, toggleFull };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (document.querySelector('dialog[open]')) return; // a modal dialog makes the page behind it inert
      const { player: p, onToggleCaptions: cc } = latest.current;
      switch (e.key) {
        case ' ':
          if (e.target instanceof Element && e.target.closest('button')) return; // the button handles its own Space
          e.preventDefault();
          p.toggle();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          p.step(-5);
          break;
        case 'ArrowRight':
          e.preventDefault();
          p.step(5);
          break;
        case '[':
          p.jump(-1);
          break;
        case ']':
          p.jump(1);
          break;
        case 'c':
        case 'C':
          cc();
          break;
        case 'f':
        case 'F':
          latest.current.toggleFull();
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const playing = player.state === 'playing';
  const current = chapters.find((c) => c.id === player.position?.chapterId);
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label={playing ? 'Pause' : 'Play'}
        onClick={player.toggle}
        className="bd sh flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-og-yellow text-lg text-og-black active:translate-y-[2px] active:shadow-none"
      >
        <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
      </button>
      <h2 className="min-w-0 flex-1 truncate font-black text-og-black">{current?.title ?? ''}</h2>
      <span className="rounded-[6px] bg-og-black px-2 py-1 text-xs font-bold tabular-nums text-og-cream">
        {fmt(globalTime(chapters, player.position))} / {fmt(total(chapters))}
      </span>
      <button
        type="button"
        aria-pressed={captionsOn}
        onClick={onToggleCaptions}
        className={`bd cursor-pointer rounded-[10px] px-3 py-1 text-xs font-black text-og-black ${captionsOn ? 'bg-og-yellow' : 'bg-og-white'}`}
      >
        CC
      </button>
      {fullscreenTarget && (
        <button
          type="button"
          aria-label={full ? 'Exit full screen' : 'Full screen'}
          aria-pressed={full}
          onClick={toggleFull}
          className={`bd cursor-pointer rounded-[10px] px-3 py-1 text-xs font-black text-og-black ${full ? 'bg-og-yellow' : 'bg-og-white'}`}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d={full ? 'M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4' : 'M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4'} />
          </svg>
        </button>
      )}
    </div>
  );
}
