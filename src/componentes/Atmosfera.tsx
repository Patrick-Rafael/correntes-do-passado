// Camadas permanentes por cima de tudo: granulado de filme e vinheta.
// E a chuva, que o mapa e os locais chuvosos ligam.
import { useEffect, useRef } from 'react';

const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Granulado() {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = tela.current!;
    const ctx = c.getContext('2d')!;
    const L = 192;
    c.width = L;
    c.height = L;
    const img = ctx.createImageData(L, L);
    let quadro = 0;
    let id = 0;
    const desenhar = () => {
      // ~12 quadros por segundo: o granulado de filme não é liso.
      if (quadro++ % 5 === 0) {
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = (Math.random() * 255) | 0;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      }
      if (!reduzir()) id = requestAnimationFrame(desenhar);
    };
    desenhar();
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <>
      <canvas ref={tela} className="granulado" aria-hidden="true" />
      <div className="vinheta" aria-hidden="true" />
    </>
  );
}

export function Chuva({ intensidade = 1 }: { intensidade?: number }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reduzir()) return;
    const c = tela.current!;
    const ctx = c.getContext('2d')!;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ajustar = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    ajustar();
    window.addEventListener('resize', ajustar);

    const total = Math.round(((w * h) / 9000) * intensidade);
    const gotas = Array.from({ length: total }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      v: 9 + Math.random() * 10,
      l: 10 + Math.random() * 16,
      a: 0.08 + Math.random() * 0.16,
    }));
    const vento = 0.18;
    let id = 0;
    const passo = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (const g of gotas) {
        ctx.strokeStyle = `rgba(200, 210, 205, ${g.a})`;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(g.x - g.l * vento, g.y - g.l);
        ctx.stroke();
        g.y += g.v;
        g.x += g.v * vento;
        if (g.y - g.l > h) {
          g.y = -g.l;
          g.x = Math.random() * (w + 100) - 50;
        }
      }
      id = requestAnimationFrame(passo);
    };
    passo();
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', ajustar);
    };
  }, [intensidade]);
  return <canvas ref={tela} className="chuva" aria-hidden="true" />;
}
