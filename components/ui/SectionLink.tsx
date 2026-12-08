// From Uiverse.io by Ashon-G - https://uiverse.io/Ashon-G/mean-mayfly-77
// MIT License, Copyright (c) Ashon-G (Vashon Gonzales)
import type { ComponentProps, CSSProperties } from "react";
import { ButtonLink } from "./Button";
import styles from "./SectionLink.module.css";

const orbs = [
  { tone: "mint", blur: 8, points: [[0, -40], [0, 16], [12, 64]] },
  { tone: "green", blur: 12, points: [[92, 8], [80, -10], [72, -48]] },
  { tone: "teal", blur: 14, points: [[-12, -12], [20, 12], [12, 4]] },
  { tone: "teal", blur: 14, points: [[80, -12], [76, -12], [112, -8]] },
  { tone: "plum", blur: 16, points: [[12, -4], [84, 28], [40, -32]] },
  { tone: "plum", blur: 16, points: [[56, 16], [28, -16], [76, -56]] },
  { tone: "green", blur: 12, points: [[8, 28], [8, 28], [20, -60]] },
  { tone: "green", blur: 12, points: [[28, -4], [32, -4], [56, -20]] },
  { tone: "mint", blur: 8, points: [[20, -12], [20, -12], [80, -8]] },
  { tone: "mint", blur: 8, points: [[64, 16], [68, 20], [100, 28]] },
  { tone: "green", blur: 12, points: [[4, 4], [4, 4], [68, 20]] },
  { tone: "green", blur: 14, points: [[52, 4], [56, 0], [60, -32]] },
] as const;

function position([x, y]: readonly [number, number]) {
  return `calc(${x} * 100cqw / 132) ${y}px`;
}

type SectionLinkProps = Omit<ComponentProps<typeof ButtonLink>, "variant"> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function SectionLink({ variant = "primary", className = "", children, ...props }: SectionLinkProps) {
  return (
    <ButtonLink
      {...props}
      variant="ghost"
      className={`${styles.link} ${variant === "primary" ? styles.primary : styles.secondary} ${className}`}
    >
      <span className={styles.orbs} aria-hidden="true">
        {orbs.map(({ tone, blur, points: [start, middle, end] }, index) => (
          <span
            key={index}
            className={styles.orb}
            style={{
              "--orb-color": `var(--link-${tone})`,
              "--orb-blur": `${blur}px`,
              "--orb-start": position(start),
              "--orb-middle": position(middle),
              "--orb-end": position(end),
            } as CSSProperties}
          />
        ))}
      </span>
      <span className={styles.label}>{children}</span>
    </ButtonLink>
  );
}
