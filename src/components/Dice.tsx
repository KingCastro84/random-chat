"use client";

import { useState } from "react";
import { motion } from "framer-motion";

/** The five-pip die — the logo. Click it and it rolls. */
export function Dice({
  size = 26,
  className = "",
  spin = true,
}: {
  size?: number;
  className?: string;
  spin?: boolean;
}) {
  const [rolls, setRolls] = useState(0);

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      onClick={() => spin && setRolls((r) => r + 1)}
      animate={
        spin
          ? {
              rotate: rolls * 360,
              scale: rolls % 2 === 0 ? 1 : [1, 1.18, 1],
            }
          : {}
      }
      transition={{ type: "spring", stiffness: 220, damping: 16 }}
      style={{ cursor: spin ? "pointer" : "default" }}
      aria-hidden
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="5"
        fill="currentColor"
        opacity="0.14"
      />
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      {[
        [8, 8],
        [16, 8],
        [12, 12],
        [8, 16],
        [16, 16],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.9" fill="currentColor" />
      ))}
    </motion.svg>
  );
}
