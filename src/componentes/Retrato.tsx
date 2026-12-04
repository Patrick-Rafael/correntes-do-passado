// Foto de arquivo: cor gasta e granulada. As cores voltam ao passar o mouse.
// Sem retrato, fica uma silhueta apagada.
import { url } from '../dados';

interface Props {
  src: string | null;
  nome: string;
  foco?: string;
  tamanho?: 'mini' | 'medio' | 'grande';
  preso?: boolean;
}

export function Retrato({ src, nome, foco, tamanho = 'medio', preso = false }: Props) {
  return (
    <figure className={`retrato retrato--${tamanho} ${preso ? 'retrato--preso' : ''}`}>
      {src ? (
        <img src={url(src)} alt={`Retrato de ${nome}`} style={{ objectPosition: foco }} loading="lazy" draggable={false} />
      ) : (
        <div className="retrato__silhueta" role="img" aria-label={`${nome}, sem retrato`}>
          <img src={url('img/objetos/silhueta.webp')} alt="" draggable={false} />
        </div>
      )}
    </figure>
  );
}
