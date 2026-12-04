// O mapa de São Dimas do Vale: arrastar, pinça/roda para zoom, lanterna,
// luzes nos locais explorados e cadeados nos que ainda não foram.
// Animações com gsap direto (sem useGSAP): a névoa é compartilhada entre telas.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flashlight, SunDim } from '@phosphor-icons/react';
import { explorado, locais, url } from '../dados';
import type { Local } from '../tipos';
import { som } from '../som';
import { useNevoa } from './Nevoa';
import { Chuva } from './Atmosfera';
import { nitido, turvo } from '../desempenho';

// Tamanho nativo da imagem do mapa (img/mapa.webp).
const MW = 1672;
const MH = 941;
const ZOOM_MAX = 3;
const ZOOM_ENTRADA = 2.8;

interface Camera {
  s: number;
  x: number;
  y: number;
}

const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function Mapa({ vindoDe, aoEntrar }: { vindoDe: string | null; aoEntrar: (id: string) => void }) {
  const nevoa = useNevoa();
  const raiz = useRef<HTMLDivElement>(null);
  const camadaMapa = useRef<HTMLDivElement>(null);
  const camadaPontos = useRef<HTMLDivElement>(null);
  const lanterna = useRef<HTMLDivElement>(null);
  const chama = useRef<HTMLDivElement>(null);
  const cam = useRef<Camera>({ s: 1, x: 0, y: 0 });
  const ocupado = useRef(false);
  const arrastou = useRef(false);
  const [acesa, setAcesa] = useState(false);
  const primeiraVez = useRef(true);
  const [aviso, setAviso] = useState<Local | null>(null);
  const [dica, setDica] = useState(true);

  const medidas = () => {
    const vw = raiz.current!.clientWidth;
    const vh = raiz.current!.clientHeight;
    const s0 = Math.max(vw / MW, vh / MH);
    return { vw, vh, s0 };
  };

  const prender = (c: Camera) => {
    const { vw, vh, s0 } = medidas();
    c.s = limitar(c.s, s0, s0 * ZOOM_MAX);
    c.x = limitar(c.x, vw - MW * c.s, 0);
    c.y = limitar(c.y, vh - MH * c.s, 0);
    return c;
  };

  const aplicar = () => {
    const { s, x, y } = cam.current;
    const t = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
    camadaMapa.current!.style.transform = t;
    camadaPontos.current!.style.transform = t;
    camadaPontos.current!.style.setProperty('--escala', String(s));
  };

  /** Câmera que põe um ponto do mapa (em px do mapa) no centro da tela. */
  const centrado = (px: number, py: number, s: number): Camera => {
    const { vw, vh } = medidas();
    return { s, x: vw / 2 - px * s, y: vh / 2 - py * s };
  };

  const pontoDe = (l: Local) => [(l.x / 100) * MW, (l.y / 100) * MH] as const;

  // Posição inicial: o mapa inteiro, ou de perto do local de onde a pessoa voltou.
  useLayoutEffect(() => {
    const { s0 } = medidas();
    const origem = vindoDe ? locais.find((l) => l.id === vindoDe) : undefined;
    const [ox, oy] = origem ? pontoDe(origem) : [MW / 2, MH * 0.45];
    const destino = prender(centrado(ox, oy, s0 * (origem ? 1.15 : 1)));

    som.ambiente(['chuva', 'zumbido']);

    if (!origem) {
      cam.current = destino;
      aplicar();
      const tl = nevoa.revelar(2.6);
      tl.fromTo(camadaMapa.current, turvo(8, 0.5), { ...nitido(), duration: 2.6, ease: 'power2.out' }, 0);
      return () => void tl.kill();
    }

    cam.current = centrado(ox, oy, s0 * ZOOM_ENTRADA);
    aplicar();
    ocupado.current = true;
    const tl = gsap.timeline({ onComplete: () => void (ocupado.current = false) });
    tl.add(nevoa.revelar(2.4), 0);
    tl.fromTo(camadaMapa.current, turvo(6, 0.55), { ...nitido(), duration: 2, ease: 'power2.out' }, 0.2);
    tl.to(cam.current, { ...destino, duration: 2.6, ease: 'power3.inOut', onUpdate: aplicar }, 0.1);
    tl.fromTo(lanterna.current, { opacity: 0 }, { opacity: 1, duration: 1.2 }, 1.6);
    return () => void tl.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A chama da lanterna nunca fica parada. Só muda a escala da peça (transform):
  // não redesenha nada, então não pesa nem no celular.
  useEffect(() => {
    const t = gsap.to(chama.current, {
      scale: 'random(0.93, 1.03)',
      duration: 0.14,
      ease: 'none',
      repeat: -1,
      repeatRefresh: true,
    });
    return () => void t.kill();
  }, []);

  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    gsap.to(lanterna.current, { opacity: acesa ? 0 : 1, duration: 0.9, ease: 'power2.inOut', overwrite: 'auto' });
  }, [acesa]);

  useEffect(() => {
    if (!aviso) return;
    const id = window.setTimeout(() => setAviso(null), 2800);
    return () => window.clearTimeout(id);
  }, [aviso]);

  // Arrastar, pinça e roda do mouse.
  useEffect(() => {
    const el = raiz.current!;
    const ponteiros = new Map<number, { x: number; y: number }>();
    let inicio = { x: 0, y: 0 };
    let pinca: { d: number; s: number; cx: number; cy: number; x: number; y: number } | null = null;

    const moverLuz = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      lanterna.current!.style.transform = `translate3d(${cx - r.left}px, ${cy - r.top}px, 0)`;
    };

    const zoomEm = (cx: number, cy: number, s: number, base: Camera = cam.current) => {
      const r = el.getBoundingClientRect();
      const px = cx - r.left;
      const py = cy - r.top;
      const mx = (px - base.x) / base.s;
      const my = (py - base.y) / base.s;
      cam.current = prender({ s, x: px - mx * s, y: py - my * s });
      aplicar();
    };

    const distancia = () => {
      const [a, b] = [...ponteiros.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    };

    const aoMover = (e: PointerEvent) => {
      const antes = ponteiros.get(e.pointerId);
      if (!antes || ocupado.current) return;
      if (ponteiros.size === 1) moverLuz(e.clientX, e.clientY);
      const agora = { x: e.clientX, y: e.clientY };
      ponteiros.set(e.pointerId, agora);
      if (ponteiros.size === 1) {
        if (Math.hypot(agora.x - inicio.x, agora.y - inicio.y) > 6) arrastou.current = true;
        if (!arrastou.current) return;
        cam.current.x += agora.x - antes.x;
        cam.current.y += agora.y - antes.y;
        prender(cam.current);
        aplicar();
      } else if (ponteiros.size === 2 && pinca) {
        arrastou.current = true;
        const { d, cx, cy } = distancia();
        const s = pinca.s * (d / pinca.d);
        const base = { s: pinca.s, x: pinca.x + (cx - pinca.cx), y: pinca.y + (cy - pinca.cy) };
        zoomEm(cx, cy, s, base);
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
      moverLuz(e.clientX, e.clientY);
      setDica(false);
      ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ponteiros.size === 1) {
        inicio = { x: e.clientX, y: e.clientY };
        arrastou.current = false;
        window.addEventListener('pointermove', aoMover);
        window.addEventListener('pointerup', aoSoltar);
        window.addEventListener('pointercancel', aoSoltar);
      } else if (ponteiros.size === 2) {
        const { d, cx, cy } = distancia();
        pinca = { d, cx, cy, ...cam.current };
      }
    };

    // Com mouse, a luz acompanha o cursor mesmo sem arrastar.
    const aoPassar = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') moverLuz(e.clientX, e.clientY);
    };

    const aoRolar = (e: WheelEvent) => {
      e.preventDefault();
      if (ocupado.current) return;
      setDica(false);
      zoomEm(e.clientX, e.clientY, cam.current.s * Math.exp(-e.deltaY * 0.0015));
    };

    const aoRedimensionar = () => {
      if (ocupado.current) return;
      prender(cam.current);
      aplicar();
    };

    el.addEventListener('pointerdown', aoApertar);
    el.addEventListener('pointermove', aoPassar);
    el.addEventListener('wheel', aoRolar, { passive: false });
    window.addEventListener('resize', aoRedimensionar);
    moverLuz(el.getBoundingClientRect().left + el.clientWidth / 2, el.getBoundingClientRect().top + el.clientHeight / 2);
    return () => {
      el.removeEventListener('pointerdown', aoApertar);
      el.removeEventListener('pointermove', aoPassar);
      el.removeEventListener('wheel', aoRolar);
      window.removeEventListener('resize', aoRedimensionar);
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', aoSoltar);
      window.removeEventListener('pointercancel', aoSoltar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entrar = (l: Local) => {
    if (arrastou.current || ocupado.current) return;
    ocupado.current = true;
    setAviso(null);
    const { s0 } = medidas();
    const [px, py] = pontoDe(l);
    const alvo = centrado(px, py, s0 * ZOOM_ENTRADA);
    const tl = gsap.timeline({ onComplete: () => aoEntrar(l.id) });
    tl.to(lanterna.current, { opacity: 0, duration: 0.6, overwrite: 'auto' }, 0);
    tl.to(cam.current, { ...alvo, duration: 2.1, ease: 'power3.inOut', onUpdate: aplicar }, 0);
    tl.to(camadaPontos.current, { autoAlpha: 0, duration: 0.5 }, 0.2);
    tl.to(camadaMapa.current, { ...turvo(6, 0.5), duration: 1.1, ease: 'power1.in' }, 1.0);
    tl.add(nevoa.cobrir(1.5), 0.6);
    tl.add(() => som.tocar('porta'), 0.9);
  };

  const trancado = (l: Local, botao: HTMLButtonElement) => {
    if (arrastou.current || ocupado.current) return;
    som.tocar('corrente');
    gsap.fromTo(
      botao.querySelector('.ponto__cadeado'),
      { rotate: 0 },
      { keyframes: { rotate: [0, -16, 12, -7, 4, -1, 0] }, duration: 1, ease: 'power1.out', transformOrigin: '50% 0%' },
    );
    setAviso(l);
  };

  return (
    <main className="mapa" aria-label="Mapa de São Dimas do Vale">
      <div ref={raiz} className="mapa__janela">
        <div ref={camadaMapa} className="mapa__camada">
          <img src={url('img/mapa.webp')} alt="Vista aérea de São Dimas do Vale" width={MW} height={MH} draggable={false} />
        </div>
        <div className="neblina" aria-hidden="true" />
        <Chuva intensidade={0.7} />
        <div ref={lanterna} className="lanterna" aria-hidden="true">
          <div ref={chama} className="lanterna__luz" />
        </div>

        <div ref={camadaPontos} className="mapa__camada mapa__pontos">
          {locais.map((l) =>
            explorado(l) ? (
              <button
                key={l.id}
                className="ponto ponto--aceso"
                style={{ left: `${l.x}%`, top: `${l.y}%` }}
                onClick={() => entrar(l)}
                aria-label={`Entrar: ${l.nome}`}
              >
                <span className="ponto__luz" aria-hidden="true" />
                <span className="ponto__nome" aria-hidden="true">
                  {l.nome}
                </span>
              </button>
            ) : (
              <button
                key={l.id}
                className="ponto ponto--trancado"
                style={{ left: `${l.x}%`, top: `${l.y}%` }}
                onClick={(e) => trancado(l, e.currentTarget)}
                aria-label={`${l.nome}: não explorado`}
              >
                <span className="ponto__cadeado" aria-hidden="true">
                  <img className="ponto__elo" src={url('img/objetos/corrente.webp')} alt="" draggable={false} />
                  <img className="ponto__tranca" src={url('img/objetos/cadeado.webp')} alt="" draggable={false} />
                </span>
              </button>
            ),
          )}
          {aviso && (
            <div className="aviso papel" style={{ left: `${aviso.x}%`, top: `${aviso.y}%` }} role="status" key={aviso.id}>
              <strong>{aviso.nome}</strong>
              <span>Não explorado.</span>
            </div>
          )}
        </div>
      </div>

      <div className="mapa__controles">
        <button className="botao-tela" onClick={() => setAcesa((a) => !a)} aria-pressed={acesa}>
          {acesa ? <Flashlight aria-hidden="true" /> : <SunDim aria-hidden="true" />}
          {acesa ? 'Usar lanterna' : 'Acender o mapa'}
        </button>
      </div>

      {dica && <p className="mapa__dica">Arraste para explorar a cidade. As luzes marcam os lugares que vocês já conhecem.</p>}
    </main>
  );
}
