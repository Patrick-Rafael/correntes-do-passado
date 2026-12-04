// O véu de névoa que cobre a tela nas passagens entre o mapa e os locais.
// Qualquer tela pede `cobrir()` ou `revelar()` e recebe uma timeline do GSAP
// para encaixar na própria coreografia.
import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';
import gsap from 'gsap';

interface ControleNevoa {
  cobrir: (duracao?: number) => gsap.core.Timeline;
  revelar: (duracao?: number) => gsap.core.Timeline;
  /** Deixa a névoa fechada sem animar (ex.: ao abrir o site direto num local). */
  fechada: () => void;
}

const Contexto = createContext<ControleNevoa | null>(null);

export function useNevoa() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useNevoa fora do NevoaProvider');
  return c;
}

const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function NevoaProvider({ children }: { children: ReactNode }) {
  const veu = useRef<HTMLDivElement>(null);

  const camadas = () => {
    const raiz = veu.current!;
    return {
      raiz,
      escuro: raiz.querySelector('.nevoa__escuro')!,
      nuvens: gsap.utils.toArray<HTMLElement>('.nevoa__nuvem', raiz),
    };
  };

  const cobrir = useCallback((duracao = 1.6) => {
    const { raiz, escuro, nuvens } = camadas();
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    tl.set(raiz, { autoAlpha: 1 });
    if (reduzir()) {
      return tl.fromTo(escuro, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    }
    // As nuvens entram pelas bordas e se fecham no centro; o escuro vem por baixo.
    nuvens.forEach((n, i) => {
      const lado = i % 2 === 0 ? -1 : 1;
      tl.fromTo(
        n,
        { opacity: 0, xPercent: lado * (18 + i * 6), yPercent: (i - 1) * 8, scale: 1.5 },
        { opacity: 1, xPercent: 0, yPercent: 0, scale: 1, duration: duracao, ease: 'power3.out' },
        i * 0.12,
      );
    });
    tl.fromTo(escuro, { opacity: 0 }, { opacity: 1, duration: duracao * 0.8, ease: 'power1.in' }, duracao * 0.3);
    return tl;
  }, []);

  const revelar = useCallback((duracao = 2.4) => {
    const { raiz, escuro, nuvens } = camadas();
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: () => void gsap.set(raiz, { autoAlpha: 0 }) });
    tl.set(raiz, { autoAlpha: 1 });
    if (reduzir()) {
      tl.set(nuvens, { opacity: 0 });
      return tl.to(escuro, { opacity: 0, duration: 0.5 });
    }
    tl.to(escuro, { opacity: 0, duration: duracao * 0.55, ease: 'power1.out' }, 0);
    // A névoa se abre devagar, como se o ar clareasse: cada camada vai para um lado.
    nuvens.forEach((n, i) => {
      const lado = i % 2 === 0 ? 1 : -1;
      tl.to(
        n,
        { opacity: 0, xPercent: lado * (22 + i * 8), yPercent: -6 + i * 5, scale: 1.35, duration: duracao, ease: 'power2.in' },
        0.15 + i * 0.18,
      );
    });
    return tl;
  }, []);

  const fechada = useCallback(() => {
    const { raiz, escuro, nuvens } = camadas();
    gsap.set(raiz, { autoAlpha: 1 });
    gsap.set(escuro, { opacity: 1 });
    gsap.set(nuvens, { opacity: 1, xPercent: 0, yPercent: 0, scale: 1 });
  }, []);

  const valor = useMemo(() => ({ cobrir, revelar, fechada }), [cobrir, revelar, fechada]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div ref={veu} className="nevoa" aria-hidden="true">
        <div className="nevoa__escuro" />
        <div className="nevoa__nuvem nevoa__nuvem--1" />
        <div className="nevoa__nuvem nevoa__nuvem--2" />
        <div className="nevoa__nuvem nevoa__nuvem--3" />
      </div>
    </Contexto.Provider>
  );
}
