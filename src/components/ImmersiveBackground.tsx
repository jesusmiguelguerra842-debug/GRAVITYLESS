import React, { useEffect, useState, useMemo } from 'react';
import { motion, useSpring, useMotionValue, useTransform } from 'motion/react';

export default function ImmersiveBackground() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth out the mouse movement for the spotlight
  const springConfig = { damping: 25, stiffness: 150 };
  const spotlightX = useSpring(mouseX, springConfig);
  const spotlightY = useSpring(mouseY, springConfig);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  return (
    <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden bg-[#0B0C10]">
      {/* Mouse Spotlight Effect */}
      <motion.div
        style={{
          left: spotlightX,
          top: spotlightY,
        }}
        className="absolute w-[600px] h-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
      >
        <div className="w-full h-full bg-cyan-500/10 blur-[120px] rounded-full" />
      </motion.div>

      {/* Floating Starfield */}
      <div className="absolute inset-0 opacity-30">
        <StarField />
      </div>

      {/* Ambient Animated SVG Blobs */}
      <div className="absolute inset-0">
        <AmbientBlob color="rgba(56, 189, 248, 0.05)" size={600} top="10%" left="-10%" delay={0} />
        <AmbientBlob color="rgba(129, 140, 248, 0.05)" size={500} top="60%" left="70%" delay={2} />
        <AmbientBlob color="rgba(56, 189, 248, 0.03)" size={400} top="30%" left="30%" delay={4} />
      </div>

      {/* Subtle Grid Pattern */}
      <div className="absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, rgba(56, 189, 248, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.05) 1px, transparent 1px)`,
            backgroundSize: '60px 60px'
          }}
        />
      </div>
    </div>
  );
}

function StarField() {
  const stars = useMemo(() => Array.from({ length: 50 }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 2,
    duration: 3 + Math.random() * 5,
    delay: Math.random() * 5,
  })), []);

  return (
    <div className="absolute inset-0">
      {stars.map((star, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-cyan-200/30"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: star.size,
            height: star.size,
          }}
          animate={{
            opacity: [0.2, 0.8, 0.2],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: star.duration,
            repeat: Infinity,
            delay: star.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

function AmbientBlob({ color, size, top, left, delay }: { color: string, size: number, top: string, left: string, delay: number }) {
  return (
    <motion.div
      animate={{
        x: [0, 50, -50, 0],
        y: [0, -50, 50, 0],
        scale: [1, 1.1, 0.9, 1],
      }}
      transition={{
        duration: 20,
        repeat: Infinity,
        ease: "easeInOut",
        delay: delay,
      }}
      style={{
        position: 'absolute',
        width: size,
        height: size,
        top,
        left,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
        filter: 'blur(60px)',
      }}
    />
  );
}
