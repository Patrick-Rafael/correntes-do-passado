// Ficha de arquivo de um NPC: retrato, descrição e como ele vê cada investigador.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { X } from '@phosphor-icons/react';
import { acharInvestigador, investigadores } from '../dados';
import type { Npc } from '../tipos';
import { som } from '../som';
import { Retrato } from './Retrato';
import { SeloRelacao } from './Relacao';

export function FichaNpc({ npc, aoFechar }: { npc: Npc; aoFechar: () => void }) {
  const fundo = useRef<HTMLDivElement>(null);
  const folha = useRef<HTMLElement>(null);
  const fechar = useRef<HTMLButtonElement>(null);
  const saindo = useRef(false);

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    som.tocar('papel');
    const tl = gsap.timeline();
    tl.fromTo(fundo.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
    tl.fromTo(
      folha.current,
      { autoAlpha: 0, y: 40, rotate: 3 },
      { autoAlpha: 1, y: 0, rotate: -0.8, duration: 0.7, ease: 'power3.out' },
      0.05,
    );
    fechar.current?.focus();
    return () => {
      tl.kill();
      anterior?.focus?.();
    };
  }, [npc.id]);

  const sair = () => {
    if (saindo.current) return;
    saindo.current = true;
    som.tocar('papel', 0.7);
    gsap
      .timeline({ onComplete: aoFechar })
      .to(folha.current, { autoAlpha: 0, y: 30, rotate: 2, duration: 0.35, ease: 'power2.in' })
      .to(fundo.current, { autoAlpha: 0, duration: 0.25 }, '<0.1');
  };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && sair();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  // Mostra todos os investigadores; quem ainda não tem relação aparece como desconhecido.
  const relacoes = investigadores.map((inv) => {
    const r = npc.relacoes.find((x) => x.investigador === inv.id);
    return { inv, estado: r?.estado ?? 'desconhecido', nota: r?.nota ?? '' };
  });

  return (
    <div ref={fundo} className="ficha-npc" onClick={(e) => e.target === fundo.current && sair()}>
      <article ref={folha} className="ficha-npc__folha papel papel--pasta" role="dialog" aria-modal="true" aria-labelledby="ficha-npc-nome">
        <button ref={fechar} className="ficha-npc__fechar" onClick={sair}>
          <X aria-hidden="true" /> Fechar ficha
        </button>
        <div className="ficha-npc__topo">
          <Retrato src={npc.retrato} nome={npc.nome} foco={npc.foco} tamanho="grande" preso />
          <div className="ficha-npc__identidade">
            <h2 id="ficha-npc-nome">{npc.nome}</h2>
            {npc.ocupacao && <p className="ficha-npc__ocupacao">{npc.ocupacao}</p>}
            <p className="ficha-npc__descricao">{npc.descricao}</p>
          </div>
        </div>

        <div className="divisoria" aria-hidden="true" />

        <h3 className="ficha-npc__subtitulo">Com os investigadores</h3>
        <ul className="ficha-npc__relacoes">
          {relacoes.map(({ inv, estado, nota }) => (
            <li key={inv.id}>
              <Retrato src={acharInvestigador(inv.id)?.retrato ?? null} nome={inv.nome} foco={inv.foco} tamanho="mini" />
              <div className="ficha-npc__relacao">
                <span className="ficha-npc__inv">{inv.nome}</span>
                <SeloRelacao estado={estado} />
                {nota && <span className="ficha-npc__nota">{nota}</span>}
              </div>
            </li>
          ))}
        </ul>
      </article>
    </div>
  );
}
