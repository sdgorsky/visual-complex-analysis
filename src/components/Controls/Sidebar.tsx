import type { ReactNode } from "react";
import styles from "./Sidebar.module.css";

interface Props {
  children: ReactNode;
}

export function Sidebar({ children }: Props) {
  return (
    <aside className={styles.sidebar}>
      <div>
        <div className={styles.title}>Complex Analysis</div>
        <div className={styles.subtitle}>Function Transformations</div>
      </div>
      {children}
    </aside>
  );
}
