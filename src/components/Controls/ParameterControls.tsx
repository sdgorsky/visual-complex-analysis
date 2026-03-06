import { useState, useCallback } from "react";
import type { ParamDef } from "../../types";
import styles from "./ParameterControls.module.css";

interface Props {
  params: ParamDef[];
  values: Record<string, number>;
  onChange: (key: string, value: number) => void;
}

export function ParameterControls({ params, values, onChange }: Props) {
  return (
    <div className={styles.section}>
      <div className={styles.label}>Parameters</div>
      {params.map((p) => (
        <ParamSlider
          key={p.key}
          param={p}
          value={values[p.key] ?? p.default}
          onChange={onChange}
        />
      ))}
    </div>
  );
}

function ParamSlider({
  param,
  value,
  onChange,
}: {
  param: ParamDef;
  value: number;
  onChange: (key: string, value: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const display = Number.isInteger(value) ? String(value) : value.toFixed(2);

  const commitDraft = useCallback(() => {
    setEditing(false);
    const parsed = parseFloat(draft);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(param.max, Math.max(param.min, parsed));
      onChange(param.key, clamped);
    }
  }, [draft, param, onChange]);

  return (
    <div className={styles.param}>
      <div className={styles.paramHeader}>
        <span className={styles.paramLabel}>{param.label}</span>
        {editing ? (
          <input
            className={styles.paramInput}
            type="text"
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitDraft();
              if (e.key === "Escape") setEditing(false);
            }}
          />
        ) : (
          <span
            className={styles.paramInput}
            style={{ cursor: "text" }}
            onClick={() => {
              setDraft(display);
              setEditing(true);
            }}
          >
            {display}
          </span>
        )}
      </div>
      <input
        type="range"
        className={styles.slider}
        min={param.min}
        max={param.max}
        step={param.step}
        value={value}
        onChange={(e) => onChange(param.key, parseFloat(e.target.value))}
      />
    </div>
  );
}
