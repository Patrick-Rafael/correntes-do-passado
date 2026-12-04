// A foto do local em tela cheia: abre inteira e dá para arrastar, aproximar com
// pinça ou roda do mouse e ampliar com toque duplo. Pensado para o celular, onde
// o dossiê cobre boa parte da foto.
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { X } from '@phosphor-icons/react';
import { som } from '../som';

interface Camera {
  s: number;
  x: number;
  y: number;
}

const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function VisorFoto({ src, nome, aoFechar }: { src: string; nome: string; aoFechar: () => void }) {
  const fundo = useRef<HTMLDivElement>(null);
  const janela = useRef<HTMLDivElement>(null);
  const foto = useRef<HTMLImageElement>(null);
  const fechar = useRef<HTMLButtonElement>(null);
  const cam = useRef<Camera>({ s: 1, x: 0, y: 0 });
  const tam = useRef({ w: 0, h: 0 });
  const saindo = useRef(false);
  const [dica, setDica] = useState(true);

  // s0: a foto inteira cabe na tela. Dá para aproximar até 4x isso (ou 2x o "preencher").
  const medidas = () => {
    const vw = janela.current!.clientWidth;
    const vh = janela.current!.clientHeight;
    const { w, h } = tam.current;
    const s0 = Math.min(vw / w, vh / h);
    const smax = Math.max(s0 * 4, Math.max(vw / w, vh / h) * 2);
    return { vw, vh, s0, smax };
  };

  // Menor que a tela: fica centralizada. Maior: não deixa sobrar borda vazia.
  const prender = (c: Camera) => {
    const { vw, vh, s0, smax } = medidas();
    c.s = limitar(c.s, s0, smax);
    const iw = tam.current.w * c.s;
    const ih = tam.current.h * c.s;
    c.x = iw <= vw ? (vw - iw) / 2 : limitar(c.x, vw - iw, 0);
    c.y = ih <= vh ? (vh - ih) / 2 : limitar(c.y, vh - ih, 0);
    return c;
  };

  const aplicar = () => {
    const { s, x, y } = cam.current;
    foto.current!.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
  };

  /** Câmera com escala s mantendo o ponto (px, py) da tela parado. */
  const zoomEm = (px: number, py: number, s: number, base: Camera = cam.current): Camera => {
    const mx = (px - base.x) / base.s;
    const my = (py - base.y) / base.s;
    return prender({ s, x: px - mx * s, y: py - my * s });
  };

  const animarPara = (alvo: Camera) => {
    gsap.to(cam.current, { ...alvo, duration: 0.45, ease: 'power3.out', onUpdate: aplicar, overwrite: true });
  };

  // Entrada: quando a imagem tem tamanho conhecido, encaixa inteira e surge.
  const aoCarregar = () => {
    const el = foto.current!;
    if (tam.current.w) return; // onLoad e o caso "já estava em cache" podem chegar os dois
    tam.current = { w: el.naturalWidth, h: el.naturalHeight };
    el.style.width = `${el.naturalWidth}px`;
    el.style.height = `${el.naturalHeight}px`;
    const { s0 } = medidas();
    const final = prender({ s: s0, x: 0, y: 0 });
    cam.current = zoomEm(janela.current!.clientWidth / 2, janela.current!.clientHeight / 2, s0 * 0.94, final);
    aplicar();
    gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
    animarPara(final);
  };

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    som.tocar('papel', 0.5);
    gsap.fromTo(fundo.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
    fechar.current?.focus();
    const id = window.setTimeout(() => setDica(false), 4500);
    if (foto.current?.complete && foto.current.naturalWidth) aoCarregar();
    return () => {
      window.clearTimeout(id);
      anterior?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sair = () => {
    if (saindo.current) return;
    saindo.current = true;
    gsap.to(fundo.current, { autoAlpha: 0, duration: 0.3, ease: 'power2.in', onComplete: aoFechar });
  };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        sair();
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  // Arrastar, pinça, roda do mouse e toque duplo.
  useEffect(() => {
    const el = janela.current!;
    const ponteiros = new Map<number, { x: number; y: number }>();
    let pinca: { d: number; cx: number; cy: number; base: Camera } | null = null;
    let ultimoToque = { t: 0, x: 0, y: 0 };

    const local = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      return [cx - r.left, cy - r.top] as const;
    };
    const distancia = () => {
      const [a, b] = [...ponteiros.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    };

    const alternarZoom = (cx: number, cy: number) => {
      const { s0 } = medidas();
      const [px, py] = local(cx, cy);
      animarPara(cam.current.s > s0 * 1.2 ? prender({ s: s0, x: 0, y: 0 }) : zoomEm(px, py, s0 * 2.5));
    };

    const aoMover = (e: PointerEvent) => {
      const antes = ponteiros.get(e.pointerId);
      if (!antes || !tam.current.w) return;
      const agora = { x: e.clientX, y: e.clientY };
      ponteiros.set(e.pointerId, agora);
      if (ponteiros.size === 1) {
        cam.current.x += agora.x - antes.x;
        cam.current.y += agora.y - antes.y;
        prender(cam.current);
        aplicar();
      } else if (ponteiros.size === 2 && pinca) {
        const { d, cx, cy } = distancia();
        const [px, py] = local(cx, cy);
        const [bx, by] = local(pinca.cx, pinca.cy);
        const base = { s: pinca.base.s, x: pinca.base.x + (px - bx), y: pinca.base.y + (py - by) };
        cam.current = zoomEm(px, py, pinca.base.s * (d / pinca.d), base);
        aplicar();
      }
    };

    const aoSoltar = (e: PointerEvent) => {
      ponteiros.delete(e.pointerId);
      if (ponteiros.size < 2) pinca = null;
      if (ponteiros.size === 0) {
        window.removeEventListener('pointermove', aoMover);
        window.removeEventListener('pointerup', aoSoltar);
        window.removeEventListener('pointercancel', aoSoltar);
      }
    };

    const aoApertar = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      setDica(false);
      gsap.killTweensOf(cam.current);
      ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ponteiros.size === 1) {
        // Toque duplo no celular (no computador o dblclick cuida disso).
        if (e.pointerType !== 'mouse') {
          const t = performance.now();
          if (t - ultimoToque.t < 300 && Math.hypot(e.clientX - ultimoToque.x, e.clientY - ultimoToque.y) < 30) {
            alternarZoom(e.clientX, e.clientY);
            ultimoToque = { t: 0, x: 0, y: 0 };
          } else {
            ultimoToque = { t, x: e.clientX, y: e.clientY };
          }
        }
        window.addEventListener('pointermove', aoMover);
        window.addEventListener('pointerup', aoSoltar);
        window.addEventListener('pointercancel', aoSoltar);
      } else if (ponteiros.size === 2) {
        pinca = { ...distancia(), base: { ...cam.current } };
      }
    };

    const aoDuploClique = (e: MouseEvent) => alternarZoom(e.clientX, e.clientY);

    const aoRolar = (e: WheelEvent) => {
      e.preventDefault();
      if (!tam.current.w) return;
      setDica(false);
      gsap.killTweensOf(cam.current);
      const [px, py] = local(e.clientX, e.clientY);
      cam.current = zoomEm(px, py, cam.current.s * Math.exp(-e.deltaY * 0.0015));
      aplicar();
    };

    const aoRedimensionar = () => {
      if (!tam.current.w) return;
      prender(cam.current);
      aplicar();
    };

    el.addEventListener('pointerdown', aoApertar);
    el.addEventListener('dblclick', aoDuploClique);
    el.addEventListener('wheel', aoRolar, { passive: false });
    window.addEventListener('resize', aoRedimensionar);
    return () => {
      el.removeEventListener('pointerdown', aoApertar);
      el.removeEventListener('dblclick', aoDuploClique);
      el.removeEventListener('wheel', aoRolar);
      window.removeEventListener('resize', aoRedimensionar);
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', aoSoltar);
      window.removeEventListener('pointercancel', aoSoltar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={fundo} className="visor" role="dialog" aria-modal="true" aria-label={`Foto: ${nome}`}>
      <div ref={janela} className="visor__janela">
        <img ref={foto} className="visor__foto" src={src} alt={nome} onLoad={aoCarregar} draggable={false} />
      </div>
      <div className="visor__topo">
        <span className="visor__nome">{nome}</span>
        <button ref={fechar} className="botao-tela" onClick={sair}>
          <X aria-hidden="true" /> Fechar foto
        </button>
      </div>
      {dica && <p className="visor__dica">Arraste para mover. Use dois dedos ou a roda do mouse para aproximar.</p>}
    </div>
  );
}
