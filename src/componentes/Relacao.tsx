// Afinidade entre um NPC e um investigador: um pedaço de corrente com até 6 elos.
// Elos firmes até o valor, elos apagados depois. É mútua: um valor por par.
import { LinkSimpleHorizontal } from '@phosphor-icons/react';

export const MAX_AFINIDADE = 6;

export const limitarAfinidade = (v: number | undefined) =>
  Math.max(0, Math.min(MAX_AFINIDADE, Math.round(Number(v) || 0)));

const rotulo = (v: number) => `Afinidade ${v} de ${MAX_AFINIDADE}`;

/**
 * Sem `aoEscolher`, só mostra. Com `aoEscolher` (no admin), cada elo vira um botão:
 * clicar num elo marca até ele; clicar no último elo firme tira um.
 */
export function Afinidade({ valor, aoEscolher }: { valor: number | undefined; aoEscolher?: (v: number) => void }) {
  const v = limitarAfinidade(valor);
  const elos = Array.from({ length: MAX_AFINIDADE }, (_, i) => i < v);

  if (!aoEscolher) {
    return (
      <span className="afinidade" role="img" aria-label={rotulo(v)} title={rotulo(v)}>
        {elos.map((firme, i) => (
          <LinkSimpleHorizontal
            key={i}
            className={`afinidade__elo ${firme ? 'afinidade__elo--firme' : ''}`}
            weight={firme ? 'bold' : 'light'}
            aria-hidden="true"
          />
        ))}
      </span>
    );
  }

  return (
    <span className="afinidade afinidade--editavel" role="group" aria-label={rotulo(v)}>
      {elos.map((firme, i) => (
        <button
          key={i}
          type="button"
          className={`afinidade__elo ${firme ? 'afinidade__elo--firme' : ''}`}
          aria-label={`${i + 1} de ${MAX_AFINIDADE}`}
          aria-pressed={firme}
          onClick={() => aoEscolher(v === i + 1 ? i : i + 1)}
        >
          <LinkSimpleHorizontal weight={firme ? 'bold' : 'light'} aria-hidden="true" />
        </button>
      ))}
      <span className="afinidade__numero">{v}/{MAX_AFINIDADE}</span>
    </span>
  );
}
