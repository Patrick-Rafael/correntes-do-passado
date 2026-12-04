// Texto que aparece letra a letra, como numa máquina de escrever.
// O espaço do texto inteiro já fica reservado, então nada pula na tela.
// Um clique completa tudo de uma vez.
import { useEffect, useRef, useState } from 'react';
import { som } from '../som';

interface Props {
  texto: string;
  ativo: boolean;
  /** milissegundos por letra */
  ritmo?: number;
  className?: string;
  aoTerminar?: () => void;
}

const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Datilografia({ texto, ativo, ritmo = 16, className, aoTerminar }: Props) {
  const [n, setN] = useState(0);
  const terminou = useRef(false);

  useEffect(() => {
    setN(0);
    terminou.current = false;
  }, [texto]);

  useEffect(() => {
    if (!ativo) return;
    if (reduzir()) {
      setN(texto.length);
      return;
    }
    let ultimoSom = 0;
    const id = window.setInterval(() => {
      setN((atual) => {
        if (atual >= texto.length) {
          window.clearInterval(id);
          return atual;
        }
        // Pausa um pouco mais nas pontuações.
        const c = texto[atual];
        const agora = performance.now();
        if (c && /\S/.test(c) && agora - ultimoSom > 70) {
          som.tocar('tecla', 0.6 + Math.random() * 0.5);
          ultimoSom = agora;
        }
        return atual + 1;
      });
    }, ritmo);
    return () => window.clearInterval(id);
  }, [ativo, texto, ritmo]);

  useEffect(() => {
    if (n >= texto.length && texto.length > 0 && !terminou.current) {
      terminou.current = true;
      aoTerminar?.();
    }
  }, [n, texto, aoTerminar]);

  const visivel = ativo ? texto.slice(0, n) : '';
  const resto = ativo ? texto.slice(n) : texto;

  return (
    <div className={`datilografia ${className ?? ''}`} onClick={() => setN(texto.length)}>
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true">
        {visivel}
        {ativo && n < texto.length && <span className="datilografia__cursor" />}
        <span className="datilografia__resto">{resto}</span>
      </span>
    </div>
  );
}
