"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, motion } from "framer-motion";

interface CountUpProps {
  target: string;
  duration?: number;
  className?: string;
}

export function CountUp({ target, duration = 2, className }: CountUpProps) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState(target.replace(/[0-9]/g, "0"));

  useEffect(() => {
    if (!isInView) return;

    const numericPart = target.replace(/[^0-9]/g, "");
    const targetNum = parseInt(numericPart, 10);
    if (isNaN(targetNum)) {
      setDisplay(target);
      return;
    }

    const startTime = performance.now();
    const durationMs = duration * 1000;

    function update(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * targetNum);

      const currentStr = current.toString();
      let result = "";
      let numIdx = 0;
      for (const char of target) {
        if (/[0-9]/.test(char)) {
          result += numIdx < currentStr.length ? currentStr[numIdx] : "0";
          numIdx++;
        } else {
          result += char;
        }
      }
      setDisplay(result);

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }, [isInView, target, duration]);

  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={isInView ? { opacity: 1, scale: 1 } : {}}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      {display}
    </motion.span>
  );
}
