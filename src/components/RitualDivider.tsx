import React from 'react';
import { motion } from 'motion/react';

export default function RitualDivider() {
  return (
    <div className="flex justify-center w-full py-4">
      <motion.svg
        width="200"
        height="20"
        viewBox="0 0 200 20"
        initial={{ pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.5, ease: "easeInOut" }}
        viewport={{ once: true }}
        className="overflow-visible"
      >
        <motion.path
          d="M0 10 Q 50 0, 100 10 T 200 10"
          fill="transparent"
          stroke="url(#gradient)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>
      </motion.svg>
    </div>
  );
}
