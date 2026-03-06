import { useRef, useEffect, useCallback } from "react";

interface UseCanvasRendererOptions {
  onDraw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  /** When true, continuously redraws via requestAnimationFrame. */
  animate?: boolean;
}

export function useCanvasRenderer({ onDraw, animate = false }: UseCanvasRendererOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDrawRef = useRef(onDraw);
  onDrawRef.current = onDraw;
  const rafRef = useRef<number>(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = rect.width * dpr;
    const height = rect.height * dpr;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(dpr, dpr);

    onDrawRef.current(ctx, rect.width, rect.height);
  }, []);

  // Redraw when onDraw changes (non-animated redraws)
  useEffect(() => {
    draw();
  }, [onDraw, draw]);

  // Animation loop
  useEffect(() => {
    if (!animate) return;

    let running = true;
    const loop = () => {
      if (!running) return;
      draw();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [animate, draw]);

  // Redraw on resize
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      draw();
    });

    const canvas = canvasRef.current;
    if (canvas?.parentElement) {
      observer.observe(canvas.parentElement);
    }

    return () => observer.disconnect();
  }, [draw]);

  return { canvasRef };
}
