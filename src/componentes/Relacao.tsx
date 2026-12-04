import { Eye, Heart, Minus, Question, Skull, type Icon } from '@phosphor-icons/react';
import type { EstadoRelacao } from '../tipos';

export const ESTADOS: Record<EstadoRelacao, { rotulo: string; Icone: Icon; peso: 'regular' | 'fill' | 'duotone' }> = {
  desconhecido: { rotulo: 'Desconhecido', Icone: Question, peso: 'regular' },
  hostil: { rotulo: 'Hostil', Icone: Skull, peso: 'fill' },
  desconfiado: { rotulo: 'Desconfiado', Icone: Eye, peso: 'duotone' },
  neutro: { rotulo: 'Neutro', Icone: Minus, peso: 'regular' },
  simpatia: { rotulo: 'Simpatia', Icone: Heart, peso: 'regular' },
  afeicao: { rotulo: 'Afeição', Icone: Heart, peso: 'fill' },
};

export const ORDEM_ESTADOS: EstadoRelacao[] = ['desconhecido', 'hostil', 'desconfiado', 'neutro', 'simpatia', 'afeicao'];

/** Ícone carimbado em tinta, na cor do estado da relação. */
export function SeloRelacao({ estado }: { estado: EstadoRelacao }) {
  const { Icone, peso, rotulo } = ESTADOS[estado] ?? ESTADOS.desconhecido;
  return (
    <span className={`selo selo--${estado}`}>
      <Icone weight={peso} aria-hidden="true" />
      <span>{rotulo}</span>
    </span>
  );
}
