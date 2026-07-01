import { useEffect, useRef } from "react";

interface StarfieldCanvasProps {
  dimming?: number;
}

export function StarfieldCanvas({ dimming = 0 }: StarfieldCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let frame = 0;
    let raf = 0;
    const stars = Array.from({ length: 150 }, (_, index) => ({
      x: Math.random(),
      y: Math.random(),
      r: index % 8 === 0 ? 2.4 : 1 + Math.random() * 1.2,
      a: 0.28 + Math.random() * 0.58,
      drift: 0.00008 + Math.random() * 0.00018,
    }));

    const draw = () => {
      const width = canvas.clientWidth * window.devicePixelRatio;
      const height = canvas.clientHeight * window.devicePixelRatio;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const fade = 1 - dimming * 0.82;
      context.clearRect(0, 0, width, height);
      const gradient = context.createRadialGradient(width * 0.5, height * 0.12, 0, width * 0.5, height * 0.5, height);
      gradient.addColorStop(0, `rgba(39, 49, 77, ${0.62 * fade})`);
      gradient.addColorStop(0.45, `rgba(16, 23, 42, ${0.88 * fade})`);
      gradient.addColorStop(1, "#070A12");
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);

      stars.forEach((star, index) => {
        const pulse = Math.sin(frame * 0.012 + index) * 0.16;
        const x = ((star.x + frame * star.drift) % 1) * width;
        const y = star.y * height;
        context.beginPath();
        context.fillStyle = `rgba(241, 238, 231, ${(star.a + pulse) * fade})`;
        context.arc(x, y, star.r * window.devicePixelRatio, 0, Math.PI * 2);
        context.fill();
      });

      frame += 1;
      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(raf);
  }, [dimming]);

  return <canvas className="starfield" ref={ref} aria-hidden="true" />;
}
