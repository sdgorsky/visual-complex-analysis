import type { Probe } from "../../types";
import styles from "./ProbeControls.module.css";

interface Props {
  probes: Probe[];
  focusedProbeId: string | null;
  animatingProbeIds: ReadonlySet<string>;
  onAddLine: () => void;
  onAddCircle: () => void;
  onRemove: (id: string) => void;
  onFocus: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<Probe>) => void;
  onToggleAnimate: (id: string) => void;
}

function toDeg(rad: number): string {
  return ((rad * 180) / Math.PI).toFixed(1);
}

function fromDeg(deg: string): number {
  return (parseFloat(deg) * Math.PI) / 180;
}

export function ProbeControls({
  probes,
  focusedProbeId,
  animatingProbeIds,
  onAddLine,
  onAddCircle,
  onRemove,
  onFocus,
  onUpdate,
  onToggleAnimate,
}: Props) {
  return (
    <div className={styles.section}>
      <div className={styles.sectionTitle}>Probes</div>
      <div className={styles.addButtons}>
        <button className={styles.addBtn} onClick={onAddLine}>
          + Line
        </button>
        <button className={styles.addBtn} onClick={onAddCircle}>
          + Circle
        </button>
      </div>
      {probes.length > 0 && (
        <div className={styles.probeList}>
          {probes.map((probe) => {
            const focused = probe.id === focusedProbeId;
            return (
              <div
                key={probe.id}
                className={`${styles.probeItem} ${focused ? styles.probeItemFocused : ""}`}
                onClick={() => onFocus(focused ? null : probe.id)}
              >
                <div className={styles.probeHeader}>
                  <span className={styles.probeLabel}>
                    <span
                      className={styles.colorSwatch}
                      style={{ background: probe.color }}
                    />
                    {probe.type === "line" ? "Line" : "Circle"}
                  </span>
                  <div className={styles.headerButtons}>
                    <button
                      className={`${styles.playBtn} ${animatingProbeIds.has(probe.id) ? styles.playBtnActive : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleAnimate(probe.id);
                      }}
                      title={animatingProbeIds.has(probe.id) ? "Stop" : "Play"}
                    >
                      {animatingProbeIds.has(probe.id) ? "\u25A0" : "\u25B6"}
                    </button>
                    <button
                      className={styles.removeBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(probe.id);
                      }}
                    >
                      x
                    </button>
                  </div>
                </div>
                {focused && (
                  <div className={styles.probeFields}>
                    <div className={styles.fieldRow}>
                      <span className={styles.fieldLabel}>Position</span>
                      <div className={styles.posInputs}>
                        <input
                          className={styles.fieldInput}
                          type="number"
                          step="0.1"
                          value={probe.center[0].toFixed(2)}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val)) {
                              onUpdate(probe.id, {
                                center: [val, probe.center[1]],
                              } as Partial<Probe>);
                            }
                          }}
                        />
                        <input
                          className={styles.fieldInput}
                          type="number"
                          step="0.1"
                          value={probe.center[1].toFixed(2)}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val)) {
                              onUpdate(probe.id, {
                                center: [probe.center[0], val],
                              } as Partial<Probe>);
                            }
                          }}
                        />
                      </div>
                    </div>
                    {probe.type === "line" && (
                      <div className={styles.fieldRow}>
                        <span className={styles.fieldLabel}>Angle</span>
                        <input
                          className={styles.fieldInput}
                          type="number"
                          step="1"
                          value={toDeg(probe.angle)}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const deg = e.target.value;
                            if (deg !== "" && !isNaN(parseFloat(deg))) {
                              onUpdate(probe.id, {
                                angle: fromDeg(deg),
                              } as Partial<Probe>);
                            }
                          }}
                        />
                      </div>
                    )}
                    {probe.type === "circle" && (
                      <div className={styles.fieldRow}>
                        <span className={styles.fieldLabel}>Radius</span>
                        <input
                          className={styles.fieldInput}
                          type="number"
                          step="0.1"
                          min="0.01"
                          value={probe.radius.toFixed(2)}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val) && val > 0) {
                              onUpdate(probe.id, {
                                radius: val,
                              } as Partial<Probe>);
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
