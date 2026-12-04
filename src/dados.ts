import locaisJson from './data/locais.json';
import npcsJson from './data/npcs.json';
import investigadoresJson from './data/investigadores.json';
import type { Investigador, Local, Npc } from './tipos';

export const locais = locaisJson as Local[];
export const npcs = npcsJson as Npc[];
export const investigadores = investigadoresJson as Investigador[];

export const explorado = (l: Local) => Boolean(l.imagem);

export const acharLocal = (id: string) => locais.find((l) => l.id === id);
export const acharNpc = (id: string) => npcs.find((n) => n.id === id);
export const acharInvestigador = (id: string) => investigadores.find((i) => i.id === id);

/** Caminho público respeitando a base do site (/correntes-do-passado/). */
export const url = (caminho: string) => `${import.meta.env.BASE_URL}${caminho.replace(/^\//, '')}`;
