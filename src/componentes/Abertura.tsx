// Tela de abertura. O título surge da névoa, e o clique em "Entrar"
// também é o gesto que permite ao navegador tocar som.
import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { url } from '../dados';
import { som } from '../som';
import { useNevoa } from './Nevoa';
import { Chuva } from './Atmosfera';
import { leve } from '../desempenho';

gsap.registerPlugin(useGSAP);

const TITULO = 'Correntes do Passado';
// No celular as letras só aparecem e somem; o desfoque por letra pesa demais.
const borrar = (px: number) => (leve ? {} : { filter: `blur(${px}px)` });

export function Abertura({ aoEntrar }: { aoEntrar: () => void }) {
  const nevoa = useNevoa();
  const raiz = useRef<HTMLDivElement>(null);
  const saindo = useRef(false);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      tl.from('.abertura__fundo', { scale: 1.15, opacity: 0, duration: 4, ease: 'power1.out' }, 0);
      tl.from('.abertura__letra', { opacity: 0, ...borrar(14), y: 6, duration: 2.2, stagger: { each: 0.07, from: 'random' } }, 0.6);
      tl.from('.abertura__corrente', { opacity: 0, xPercent: -12, clipPath: 'inset(0 100% 0 0)', duration: 2, ease: 'power3.out' }, 1.9);
      tl.from('.abertura__lugar', { opacity: 0, letterSpacing: '0.4em', duration: 2.4 }, 2.2);
      tl.from('.abertura__acoes > *', { opacity: 0, y: 10, duration: 1.2, stagger: 0.15 }, 3.2);
      gsap.to('.abertura__fundo', { xPercent: -3, yPercent: -2, scale: 1.08, duration: 30, ease: 'sine.inOut', repeat: -1, yoyo: true });
    },
    { scope: raiz },
  );

  const entrar = (comSom: boolean) => {
    if (saindo.current) return;
    saindo.current = true;
    if (comSom) som.alternar(true);
    som.tocar('corrente');
    // Sem contexto do useGSAP: esta timeline precisa sobreviver à desmontagem da abertura.
    const tl = gsap.timeline({ onComplete: aoEntrar });
    tl.to(raiz.current!.querySelectorAll('.abertura__letra'), { opacity: 0, ...borrar(12), duration: 1, stagger: { each: 0.02, from: 'random' } }, 0);
    tl.to(raiz.current!.querySelectorAll('.abertura__lugar, .abertura__acoes'), { opacity: 0, duration: 0.6 }, 0);
    tl.to(raiz.current!.querySelector('.abertura__corrente'), { y: 40, rotate: 4, opacity: 0, duration: 0.9, ease: 'power2.in' }, 0);
    tl.add(nevoa.cobrir(1.6), 0.3);
  };

  const palavras = TITULO.split(' ');

  return (
    <div ref={raiz} className="abertura">
      <img className="abertura__fundo" src={url('img/abertura.webp')} alt="" aria-hidden="true" />
      <div className="neblina neblina--forte" aria-hidden="true" />
      <Chuva intensidade={0.9} />
      <div className="abertura__conteudo">
        <h1 className="abertura__titulo" aria-label={TITULO}>
          {palavras.map((p, i) => (
            <span key={i} className="abertura__palavra" aria-hidden="true">
              {[...p].map((c, j) => (
                <span key={j} className="abertura__letra">
                  {c}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <img className="abertura__corrente" src={url('img/objetos/corrente.webp')} alt="" aria-hidden="true" draggable={false} />
        <p className="abertura__lugar">São Dimas do Vale</p>
        <div className="abertura__acoes">
          <button className="botao-entrar" onClick={() => entrar(false)}>
            Entrar
          </button>
          <button className="botao-entrar botao-entrar--som" onClick={() => entrar(true)}>
            Entrar com som
          </button>
          <p className="abertura__nota">Com fones de ouvido, a cidade fica mais perto.</p>
        </div>
      </div>
    </div>
  );
}
