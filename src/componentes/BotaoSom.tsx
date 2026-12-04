import { useEffect, useState } from 'react';
import { SpeakerSimpleHigh, SpeakerSimpleSlash } from '@phosphor-icons/react';
import { som } from '../som';

export function BotaoSom() {
  const [ligado, setLigado] = useState(som.ligado);
  useEffect(() => som.ouvir(setLigado), []);
  return (
    <button className="botao-tela botao-som" onClick={() => som.alternar()} aria-pressed={ligado}>
      {ligado ? <SpeakerSimpleHigh aria-hidden="true" /> : <SpeakerSimpleSlash aria-hidden="true" />}
      {ligado ? 'Som ligado' : 'Som desligado'}
    </button>
  );
}
