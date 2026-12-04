// Camadas permanentes por cima de tudo: granulado de filme e vinheta.
// E a chuva, que o mapa e os locais chuvosos ligam.
import { useEffect, useRef, useState } from 'react';
import { leve } from '../desempenho';

const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Granulado de filme: um ladrilho de ruído gerado uma vez só, que o CSS faz pular
 * de posição uns 12 vezes por segundo (só transform, sem redesenhar nada).
 * No celular fica só a vinheta.
 */
export function Granulado() {
  const [ruido, setRuido] = useState<string | null>(null);
  useEffect(() => {
    if (leve) return;
    const c = document.createElement('canvas');
    const L = 160;
    c.width = L;
    c.height = L;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(L, L);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    setRuido(c.toDataURL());
  }, []);
  return (
    <>
      {ruido && <div className="granulado" style={{ backgroundImage: `url(${ruido})` }} aria-hidden="true" />}
      <div className="vinheta" aria-hidden="true" />
    </>
  );
}

// Três tons de gota: cada tom vira um único traçado por quadro, em vez de um por gota.
const TONS = ['rgba(200, 210, 205, 0.1)', 'rgba(200, 210, 205, 0.16)', 'rgba(200, 210, 205, 0.23)'];

export function Chuva({ intensidade = 1 }: { intensidade?: number }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reduzir()) return;
    const c = tela.current!;
    const ctx = c.getContext('2d')!;
    let w = 0;
    let h = 0;
    // Gota de 1px não precisa de retina; no celular isso corta o trabalho em até 9x.
    const dpr = leve ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const ajustar = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    ajustar();
    window.addEventListener('resize', ajustar);

    const total = Math.round(((w * h) / 9000) * intensidade * (leve ? 0.6 : 1));
    const gotas = Array.from({ length: total }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      v: 9 + Math.random() * 10,
      l: 10 + Math.random() * 16,
      tom: i % TONS.length,
    }));
    const vento = 0.18;
    let id = 0;
    const passo = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (let t = 0; t < TONS.length; t++) {
        ctx.strokeStyle = TONS[t];
        ctx.beginPath();
        for (const g of gotas) {
          if (g.tom !== t) continue;
          ctx.moveTo(g.x, g.y);
          ctx.lineTo(g.x - g.l * vento, g.y - g.l);
        }
        ctx.stroke();
      }
      for (const g of gotas) {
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
