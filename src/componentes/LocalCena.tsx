// A tela de um local: a foto ocupa tudo e o dossiê do lugar fica pousado por cima.
// As animações aqui usam gsap direto (e não useGSAP) de propósito: a névoa é
// compartilhada entre telas e não pode ser "desfeita" quando esta tela desmonta.
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ArrowLeft, ArrowsOut } from '@phosphor-icons/react';
import { acharNpc, url } from '../dados';
import type { Local, Npc } from '../tipos';
import { som, type Loop } from '../som';
import { useNevoa } from './Nevoa';
import { Chuva } from './Atmosfera';
import { Datilografia } from './Datilografia';
import { Retrato } from './Retrato';
import { FichaNpc } from './FichaNpc';
import { VisorFoto } from './VisorFoto';
import { nitido, turvo } from '../desempenho';

export function LocalCena({ local, aoVoltar }: { local: Local; aoVoltar: () => void }) {
  const nevoa = useNevoa();
  const fundo = useRef<HTMLImageElement>(null);
  const ficha = useRef<HTMLElement>(null);
  const saindo = useRef(false);
  const [digitar, setDigitar] = useState(false);
  const [npcAberto, setNpcAberto] = useState<Npc | null>(null);
  const [fotoAberta, setFotoAberta] = useState(false);
  const pessoas = local.npcs.map(acharNpc).filter((n): n is Npc => Boolean(n));

  useEffect(() => {
    const ambiente: Loop[] = [];
    if (local.ambiente) ambiente.push(local.ambiente);
    if (local.chuva) ambiente.push('chuva');
    som.ambiente(ambiente);

    const tl = gsap.timeline();
    tl.fromTo(
      fundo.current,
      { scale: 1.22, ...turvo(18, 0.3) },
      { scale: 1.06, ...nitido(), duration: 3.4, ease: 'power2.out' },
      0,
    );
    tl.add(nevoa.revelar(2.8), 0.1);
    tl.fromTo(
      ficha.current,
      { autoAlpha: 0, x: 70, y: 10, rotate: 3 },
      { autoAlpha: 1, x: 0, y: 0, rotate: -0.6, duration: 1.2, ease: 'power3.out' },
      1.5,
    );
    tl.add(() => som.tocar('papel'), 1.5);
    tl.add(() => setDigitar(true), 2.2);
    // Depois de chegar, a câmera continua respirando devagar (só transform: barato até no celular).
    tl.to(fundo.current, { scale: 1.13, xPercent: -1.4, yPercent: -0.8, duration: 40, ease: 'sine.inOut', repeat: -1, yoyo: true });

    return () => {
      tl.kill();
    };
  }, [local.id]);

  const voltar = () => {
    if (saindo.current) return;
    saindo.current = true;
    setNpcAberto(null);
    setFotoAberta(false);
    som.tocar('porta', 0.7);
    const tl = gsap.timeline({ onComplete: aoVoltar });
    tl.to(ficha.current, { autoAlpha: 0, x: 50, rotate: 2, duration: 0.6, ease: 'power2.in' }, 0);
    tl.to(fundo.current, { scale: 1.25, ...turvo(12, 0.35), duration: 1.5, ease: 'power2.in' }, 0.1);
    tl.add(nevoa.cobrir(1.3), 0.25);
  };

  // Tocar na foto (fora do dossiê e dos botões) abre a foto inteira.
  const tocarNaCena = (e: MouseEvent) => {
    if (saindo.current || (e.target as HTMLElement).closest('.dossie, button, .ficha-npc, .visor')) return;
    setFotoAberta(true);
  };

  return (
    <main className="cena" onClick={tocarNaCena}>
      <div className="cena__palco" aria-hidden="true">
        <img ref={fundo} className="cena__fundo" src={url(local.imagem!)} alt="" />
        <div className="cena__sombra" />
        {local.chuva && <Chuva intensidade={1.1} />}
      </div>

      <div className="cena__acoes">
        <button className="botao-voltar" onClick={voltar}>
          <ArrowLeft aria-hidden="true" /> Voltar ao mapa
        </button>
        <button className="botao-voltar" onClick={() => setFotoAberta(true)}>
          <ArrowsOut aria-hidden="true" /> Ver foto
        </button>
      </div>

      <article ref={ficha} className="dossie papel" aria-labelledby="local-nome">
        <h1 id="local-nome" className="dossie__titulo">
          {local.nome}
        </h1>
        <Datilografia className="dossie__descricao" texto={local.descricao} ativo={digitar} />

        <div className="divisoria" aria-hidden="true" />

        <h2 className="dossie__subtitulo">Pessoas neste local</h2>
        {pessoas.length === 0 ? (
          <p className="dossie__vazio">Ninguém à vista. Por enquanto.</p>
        ) : (
          <ul className="dossie__pessoas">
            {pessoas.map((n) => (
              <li key={n.id}>
                <button className="cartao-npc" onClick={() => setNpcAberto(n)}>
                  <Retrato src={n.retrato} nome={n.nome} foco={n.foco} tamanho="medio" preso />
                  <span className="cartao-npc__nome">{n.nome}</span>
                  {n.ocupacao && <span className="cartao-npc__ocupacao">{n.ocupacao}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </article>

      {/* Direto no body: assim ficam por cima de tudo, inclusive do botão de som. */}
      {npcAberto && createPortal(<FichaNpc npc={npcAberto} aoFechar={() => setNpcAberto(null)} />, document.body)}
      {fotoAberta &&
        createPortal(<VisorFoto src={url(local.imagem!)} nome={local.nome} aoFechar={() => setFotoAberta(false)} />, document.body)}
    </main>
  );
}
