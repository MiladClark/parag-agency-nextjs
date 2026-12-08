// From Uiverse.io by neerajbaniwal - https://uiverse.io/neerajbaniwal/hungry-mule-59
// MIT License, Copyright (c) neerajbaniwal (Neeraj)
import type { ReactNode } from "react";
import styles from "./ShineText.module.css";

export function ShineText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`${styles.shine} ${className}`}>{children}</span>;
}
