export type EstadoRelacao =
  | 'desconhecido'
  | 'hostil'
  | 'desconfiado'
  | 'neutro'
  | 'simpatia'
  | 'afeicao';

export type Ambiente = 'cemiterio' | 'hospital' | 'delegacia' | 'estacao';

export interface Local {
  id: string;
  nome: string;
  /** Caminho dentro de public/ (ex.: img/locais/cemiterio.webp). Sem imagem = local não explorado. */
  imagem: string | null;
  /** Posição no mapa, em porcentagem da largura e da altura. */
  x: number;
  y: number;
  descricao: string;
  npcs: string[];
  ambiente?: Ambiente;
  chuva?: boolean;
  /** Só aparece no admin: lembra o mestre de que o texto é provisório. */
  rascunho?: boolean;
}

export interface Relacao {
  investigador: string;
  estado: EstadoRelacao;
  nota?: string;
}

export interface Npc {
  id: string;
  nome: string;
  ocupacao?: string;
  retrato: string | null;
  /** Ponto da foto que fica no centro do recorte (CSS object-position). */
  foco?: string;
  descricao: string;
  relacoes: Relacao[];
  rascunho?: boolean;
}

export interface Investigador {
  id: string;
  nome: string;
  retrato: string | null;
  foco?: string;
}
