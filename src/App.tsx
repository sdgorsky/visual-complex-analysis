import { useState, useCallback, useMemo } from "react";
import { FUNCTIONS, DEFAULT_FUNCTION_ID } from "./math/functions";
import type { Probe, LineProbe, CircleProbe, GridCoordType, GridStyleType } from "./types";
import { Sidebar } from "./components/Controls/Sidebar";
import { FunctionSelector } from "./components/Controls/FunctionSelector";
import { GridControls } from "./components/Controls/GridControls";
import { ParameterControls } from "./components/Controls/ParameterControls";
import { ProbeControls } from "./components/Controls/ProbeControls";
import { ComplexPlaneCanvas } from "./components/Canvas/ComplexPlaneCanvas";
import styles from "./App.module.css";

const PROBE_COLORS = [
  "#ff6b9d",
  "#51cf66",
  "#ffd43b",
  "#74c0fc",
  "#cc5de8",
  "#ff922b",
];

let nextProbeId = 1;

function getDefaults(fn: (typeof FUNCTIONS)[number]): Record<string, number> {
  const defaults: Record<string, number> = {};
  for (const p of fn.params ?? []) {
    defaults[p.key] = p.default;
  }
  return defaults;
}

export default function App() {
  const [activeFnId, setActiveFnId] = useState(DEFAULT_FUNCTION_ID);
  const [paramValues, setParamValues] = useState<Record<string, number>>({});
  const [probes, setProbes] = useState<Probe[]>([]);
  const [focusedProbeId, setFocusedProbeId] = useState<string | null>(null);
  const [animatingProbeIds, setAnimatingProbeIds] = useState<ReadonlySet<string>>(new Set());
  const [gridCoord, setGridCoord] = useState<GridCoordType>("cartesian");
  const [gridStyle, setGridStyle] = useState<GridStyleType>("gradient");

  const activeFn = FUNCTIONS.find((f) => f.id === activeFnId) ?? FUNCTIONS[0];

  const handleSelect = useCallback((id: string) => {
    setActiveFnId(id);
    const fn = FUNCTIONS.find((f) => f.id === id) ?? FUNCTIONS[0];
    setParamValues(getDefaults(fn));
  }, []);

  const handleParamChange = useCallback((key: string, value: number) => {
    setParamValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const effectiveFn = useMemo(() => {
    if (activeFn.createFn) {
      return {
        ...activeFn,
        fn: activeFn.createFn(paramValues),
        label: activeFn.createLabel
          ? activeFn.createLabel(paramValues)
          : activeFn.label,
        latex: activeFn.createLabel
          ? activeFn.createLabel(paramValues)
          : activeFn.latex,
      };
    }
    return activeFn;
  }, [activeFn, paramValues]);

  const handleAddLine = useCallback(() => {
    const id = `probe-${nextProbeId++}`;
    const color = PROBE_COLORS[(nextProbeId - 2) % PROBE_COLORS.length];
    const newProbe: LineProbe = {
      type: "line",
      id,
      center: [0, 0],
      angle: 0,
      color,
    };
    setProbes((prev) => [...prev, newProbe]);
    setFocusedProbeId(id);
  }, []);

  const handleAddCircle = useCallback(() => {
    const id = `probe-${nextProbeId++}`;
    const color = PROBE_COLORS[(nextProbeId - 2) % PROBE_COLORS.length];
    const newProbe: CircleProbe = {
      type: "circle",
      id,
      center: [0, 0],
      radius: 1,
      color,
    };
    setProbes((prev) => [...prev, newProbe]);
    setFocusedProbeId(id);
  }, []);

  const handleRemoveProbe = useCallback(
    (id: string) => {
      setProbes((prev) => prev.filter((p) => p.id !== id));
      if (focusedProbeId === id) setFocusedProbeId(null);
      setAnimatingProbeIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
    [focusedProbeId]
  );

  const handleToggleAnimate = useCallback((id: string) => {
    setAnimatingProbeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleProbeUpdate = useCallback((id: string, patch: Partial<Probe>) => {
    setProbes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } as Probe : p))
    );
  }, []);

  return (
    <div className={styles.shell}>
      <Sidebar>
        <FunctionSelector
          functions={FUNCTIONS}
          activeId={activeFnId}
          onSelect={handleSelect}
        />
        {activeFn.params && activeFn.params.length > 0 && (
          <ParameterControls
            params={activeFn.params}
            values={paramValues}
            onChange={handleParamChange}
          />
        )}
        <ProbeControls
          probes={probes}
          focusedProbeId={focusedProbeId}
          animatingProbeIds={animatingProbeIds}
          onAddLine={handleAddLine}
          onAddCircle={handleAddCircle}
          onRemove={handleRemoveProbe}
          onFocus={setFocusedProbeId}
          onUpdate={handleProbeUpdate}
          onToggleAnimate={handleToggleAnimate}
        />
        <GridControls
          gridCoord={gridCoord}
          gridStyle={gridStyle}
          onCoordChange={setGridCoord}
          onStyleChange={setGridStyle}
        />
      </Sidebar>
      <div className={styles.canvasArea}>
        <ComplexPlaneCanvas
          activeFn={effectiveFn}
          probes={probes}
          focusedProbeId={focusedProbeId}
          animatingProbeIds={animatingProbeIds}
          gridCoord={gridCoord}
          gridStyle={gridStyle}
          onProbeFocus={setFocusedProbeId}
          onProbeUpdate={handleProbeUpdate}
        />
      </div>
    </div>
  );
}
