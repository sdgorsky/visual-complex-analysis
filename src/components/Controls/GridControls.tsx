import type { GridCoordType, GridStyleType } from "../../types";
import styles from "./GridControls.module.css";

interface Props {
  gridCoord: GridCoordType;
  gridStyle: GridStyleType;
  onCoordChange: (coord: GridCoordType) => void;
  onStyleChange: (style: GridStyleType) => void;
}

export function GridControls({ gridCoord, gridStyle, onCoordChange, onStyleChange }: Props) {
  return (
    <div className={styles.section}>
      <div className={styles.label}>Grid</div>

      <div className={styles.row}>
        <span className={styles.rowLabel}>Coords</span>
        <div className={styles.toggleGroup}>
          <button
            className={`${styles.toggleBtn} ${gridCoord === "cartesian" ? styles.toggleBtnActive : ""}`}
            onClick={() => onCoordChange("cartesian")}
          >
            Cartesian
          </button>
          <button
            className={`${styles.toggleBtn} ${gridCoord === "polar" ? styles.toggleBtnActive : ""}`}
            onClick={() => onCoordChange("polar")}
          >
            Polar
          </button>
        </div>
      </div>

      <div className={styles.row}>
        <span className={styles.rowLabel}>Style</span>
        <div className={styles.toggleGroup}>
          <button
            className={`${styles.toggleBtn} ${gridStyle === "gradient" ? styles.toggleBtnActive : ""}`}
            onClick={() => onStyleChange("gradient")}
          >
            Gradient
          </button>
          <button
            className={`${styles.toggleBtn} ${gridStyle === "uniform" ? styles.toggleBtnActive : ""}`}
            onClick={() => onStyleChange("uniform")}
          >
            Uniform
          </button>
        </div>
      </div>
    </div>
  );
}
