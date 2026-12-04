// Celulares e telas pequenas recebem a versão leve dos efeitos. O visual é quase o
// mesmo; o que muda é o custo de desenhar cada quadro numa GPU de celular.
// - desfoque animado (filter: blur) vira só escurecer (opacity sobre o fundo escuro);
// - sem granulado de filme;
// - menos gotas de chuva, desenhadas sem retina.
export const leve = window.matchMedia('(pointer: coarse), (max-width: 760px)').matches;

/** Estado "fora de foco e escuro" de uma imagem grande, para as transições. */
export const turvo = (desfoque: number, brilho: number): gsap.TweenVars =>
  leve ? { opacity: brilho } : { filter: `blur(${desfoque}px) brightness(${brilho})` };

/** Volta ao normal e, no computador, tira o filtro de vez ao terminar. */
export const nitido = (): gsap.TweenVars =>
  leve ? { opacity: 1 } : { filter: 'blur(0px) brightness(1)', clearProps: 'filter' };
