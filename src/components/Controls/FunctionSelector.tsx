import type { ComplexFunctionDef } from "../../types";
import { Math } from "../Math";
import styles from "./FunctionSelector.module.css";

interface Props {
  functions: ComplexFunctionDef[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function FunctionSelector({ functions, activeId, onSelect }: Props) {
  return (
    <div className={styles.section}>
      <div className={styles.label}>f(z)</div>
      <div className={styles.grid}>
        {functions.map((f) => (
          <button
            key={f.id}
            className={`${styles.button} ${f.id === activeId ? styles.active : ""}`}
            onClick={() => onSelect(f.id)}
          >
            <Math latex={f.latex} />
          </button>
        ))}
      </div>
    </div>
  );
}
