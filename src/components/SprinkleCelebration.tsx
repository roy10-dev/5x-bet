import React, { useEffect, useRef } from 'react';

interface SprinkleCelebrationProps {
  active: boolean;
  durationMs?: number;
}

type ParticleShape = 'sprinkle' | 'ribbon' | 'star' | 'coin';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  length: number;
  color: string;
  shape: ParticleShape;
  rotation: number;
  vRot: number;
  tiltAngle: number;
  vTilt: number;
  alpha: number;
  gravity: number;
  drag: number;
}

const SPRINKLE_PALETTE = [
  '#8bc53f', // 5XBET Lime
  '#fbbf24', // Gold
  '#10b981', // Emerald
  '#00a3ff', // Electric Cyan
  '#a855f7', // Royal Violet
  '#f43f5e', // Crimson
  '#ffffff', // Sparkle White
  '#f97316', // Amber Orange
];

export const SprinkleCelebration: React.FC<SprinkleCelebrationProps> = ({
  active,
  durationMs = 3800,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];
    const shapes: ParticleShape[] = ['sprinkle', 'sprinkle', 'ribbon', 'star', 'coin'];

    const spawnBurst = (
      originX: number,
      originY: number,
      count: number,
      minAngleDeg: number,
      maxAngleDeg: number,
      minSpeed: number,
      maxSpeed: number
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = ((minAngleDeg + Math.random() * (maxAngleDeg - minAngleDeg)) * Math.PI) / 180;
        const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        particles.push({
          x: originX + (Math.random() - 0.5) * 40,
          y: originY + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: shape === 'sprinkle' ? 4 + Math.random() * 2.5 : 5 + Math.random() * 4,
          length: shape === 'sprinkle' ? 10 + Math.random() * 7 : 9 + Math.random() * 6,
          color: SPRINKLE_PALETTE[Math.floor(Math.random() * SPRINKLE_PALETTE.length)],
          shape,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          tiltAngle: Math.random() * Math.PI * 2,
          vTilt: 0.08 + Math.random() * 0.14,
          alpha: 1,
          gravity: 0.22 + Math.random() * 0.14,
          drag: 0.986,
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;

    // 1. Center Hero Shower + Dual Side Cannons
    spawnBurst(w * 0.5, h * 0.36, 55, -145, -35, 6, 15);
    spawnBurst(w * 0.14, h * 0.72, 42, -82, -28, 10, 20);
    spawnBurst(w * 0.86, h * 0.72, 42, -152, -98, 10, 20);

    // 2. Follow-up sprinkle rain across the top edge
    const rainTimer = window.setTimeout(() => {
      for (let i = 0; i < 48; i++) {
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        particles.push({
          x: Math.random() * w,
          y: -15 - Math.random() * 120,
          vx: (Math.random() - 0.5) * 2.8,
          vy: 2.2 + Math.random() * 3.8,
          size: shape === 'sprinkle' ? 4 + Math.random() * 2.5 : 5 + Math.random() * 3.5,
          length: shape === 'sprinkle' ? 11 + Math.random() * 6 : 9 + Math.random() * 5,
          color: SPRINKLE_PALETTE[Math.floor(Math.random() * SPRINKLE_PALETTE.length)],
          shape,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.18,
          tiltAngle: Math.random() * Math.PI * 2,
          vTilt: 0.06 + Math.random() * 0.12,
          alpha: 1,
          gravity: 0.14 + Math.random() * 0.08,
          drag: 0.992,
        });
      }
    }, 320);

    const startTime = performance.now();

    const drawStar = (c: CanvasRenderingContext2D, r: number) => {
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const outerA = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const innerA = outerA + Math.PI / 5;
        if (i === 0) c.moveTo(Math.cos(outerA) * r, Math.sin(outerA) * r);
        else c.lineTo(Math.cos(outerA) * r, Math.sin(outerA) * r);
        c.lineTo(Math.cos(innerA) * (r * 0.45), Math.sin(innerA) * (r * 0.45));
      }
      c.closePath();
      c.fill();
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const fadeProgress = Math.max(0, (elapsed - (durationMs - 900)) / 900);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx + Math.sin(p.tiltAngle) * 0.65;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.tiltAngle += p.vTilt;
        p.alpha = Math.max(0, 1 - fadeProgress);

        if (p.y > window.innerHeight + 40 || p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const tiltScale = Math.max(0.22, Math.abs(Math.cos(p.tiltAngle)));
        ctx.scale(1, tiltScale);
        ctx.fillStyle = p.color;

        if (p.shape === 'sprinkle') {
          // Glossy capsule sprinkle
          ctx.beginPath();
          ctx.roundRect(-p.length / 2, -p.size / 2, p.length, p.size, p.size / 2);
          ctx.fill();
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.length / 2, -p.size / 2.2, p.length, p.size * 0.85);
        } else if (p.shape === 'coin') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawStar(ctx, p.size * 0.95);
        }

        ctx.restore();
      }

      if (elapsed < durationMs && particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(rainTimer);
      window.removeEventListener('resize', resize);
    };
  }, [active, durationMs]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="win-sprinkle-celebration"
      aria-hidden="true"
      className="fixed inset-0 z-[60] pointer-events-none"
    />
  );
};
