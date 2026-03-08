"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

function ElegantShape({
  className,
  delay = 0,
  width = 400,
  height = 100,
  rotate = 0,
  gradient = "from-gray-500/[0.08]",
}: {
  className?: string;
  delay?: number;
  width?: number;
  height?: number;
  rotate?: number;
  gradient?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -100, rotate: rotate - 15 }}
      animate={{ opacity: 1, y: 0, rotate }}
      transition={{
        duration: 2.4,
        delay,
        ease: [0.23, 0.86, 0.39, 0.96],
        opacity: { duration: 1.2 },
      }}
      className={cn("absolute", className)}
    >
      <motion.div
        animate={{ y: [0, 15, 0] }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        style={{ width, height }}
        className="relative"
      >
        <div
          className={cn(
            "absolute inset-0 rounded-full",
            "bg-gradient-to-r to-transparent",
            gradient,
            "backdrop-blur-[2px] border border-gray-200/30",
            "shadow-[0_8px_32px_0_rgba(0,0,0,0.04)]",
            "after:absolute after:inset-0 after:rounded-full",
            "after:bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0.03),transparent_70%)]"
          )}
        />
      </motion.div>
    </motion.div>
  );
}

export function FloatingShapes() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <ElegantShape
        delay={0.2}
        width={500}
        height={120}
        rotate={12}
        gradient="from-indigo-300/[0.07]"
        className="left-[-10%] md:left-[-5%] top-[10%]"
      />
      <ElegantShape
        delay={0.4}
        width={400}
        height={100}
        rotate={-15}
        gradient="from-violet-300/[0.07]"
        className="right-[-5%] md:right-[0%] top-[60%]"
      />
      <ElegantShape
        delay={0.3}
        width={250}
        height={70}
        rotate={-8}
        gradient="from-blue-300/[0.06]"
        className="left-[5%] md:left-[10%] bottom-[5%]"
      />
      <ElegantShape
        delay={0.5}
        width={180}
        height={50}
        rotate={20}
        gradient="from-rose-300/[0.06]"
        className="right-[15%] md:right-[20%] top-[5%]"
      />
    </div>
  );
}
