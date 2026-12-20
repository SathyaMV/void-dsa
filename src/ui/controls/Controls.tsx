import { SPEEDS, type Speed } from "../../engine/player";
import { useApp } from "../../state/store";
import { IconNext, IconPause, IconPlay, IconPrev, IconReset, IconRestart } from "../icons";

export function Controls({ compact = false }: { compact?: boolean }) {
  const trace = useApp((s) => s.trace);
  const cursor = useApp((s) => s.cursor);
  const playing = useApp((s) => s.playing);
  const speed = useApp((s) => s.speed);
  const { play, pause, next, prev, reset, restart, seek, setSpeed } = useApp.getState();
  const total = trace?.events.length ?? 0;
  const disabled = total === 0;
  const atEnd = cursor >= total - 1;
  const started = cursor > 0;
  const playLabel = playing ? "Pause" : atEnd && started ? "Replay" : started ? "Resume" : "Play";

  return (
    <div className={`controls ${compact ? "controls--compact" : ""}`} data-testid="controls">
      <div className="controls__buttons" role="toolbar" aria-label="Execution controls">
        <button className="icon-btn" onClick={reset} disabled={disabled || (!started && !playing)} title="Reset to the first step (Home)" aria-label="Reset">
          <IconReset />
        </button>
        <button className="icon-btn" onClick={prev} disabled={disabled || cursor === 0} title="Previous step (←)" aria-label="Previous step">
          <IconPrev />
        </button>
        <button
          className="icon-btn icon-btn--primary"
          onClick={playing ? pause : play}
          disabled={disabled || total < 2}
          title={`${playLabel} (Space)`}
          aria-label={playLabel}
          data-testid="play"
        >
          {playing ? <IconPause /> : <IconPlay />}
          {!compact && <span className="icon-btn__label">{playLabel}</span>}
        </button>
        <button className="icon-btn" onClick={next} disabled={disabled || atEnd} title="Next step (→)" aria-label="Next step" data-testid="next">
          <IconNext />
        </button>
        <button className="icon-btn" onClick={restart} disabled={disabled || total < 2} title="Restart from the beginning and play" aria-label="Restart">
          <IconRestart />
        </button>
      </div>

      <div className="controls__scrub">
        <input
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={cursor}
          onChange={(e) => seek(Number(e.target.value))}
          disabled={disabled}
          aria-label="Execution step"
          className="scrubber"
          style={{ ["--pct" as string]: total > 1 ? `${(cursor / (total - 1)) * 100}%` : "0%" }}
        />
        <span className="controls__count" data-testid="step-count">
          {disabled ? "—" : `${cursor + 1} / ${total}`}
        </span>
      </div>

      <div className="speed" role="radiogroup" aria-label="Execution speed">
        {SPEEDS.map((s: Speed) => (
          <button key={s} role="radio" aria-checked={s === speed} className={`speed__opt ${s === speed ? "is-on" : ""}`} onClick={() => setSpeed(s)}>
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
}
