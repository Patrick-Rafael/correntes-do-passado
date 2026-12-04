// Sons da campanha. Todos são arquivos baixados de bibliotecas públicas (Freesound, CC0)
// e ficam em public/sons/. Se um arquivo faltar, o site segue em silêncio sem erro.
import gsap from 'gsap';
import { url } from './dados';

export type Loop = 'chuva' | 'zumbido' | 'cemiterio' | 'hospital' | 'delegacia' | 'estacao';
export type Efeito = 'tecla' | 'papel' | 'porta' | 'corrente';

const VOLUME_LOOP: Record<Loop, number> = {
  chuva: 0.35,
  zumbido: 0.22,
  cemiterio: 0.5,
  hospital: 0.35,
  delegacia: 0.3,
  estacao: 0.45,
};

const VOLUME_EFEITO: Record<Efeito, number> = {
  tecla: 0.18,
  papel: 0.45,
  porta: 0.55,
  corrente: 0.5,
};

const CHAVE = 'cdp:som';

class Mesa {
  ligado = false;
  private loops = new Map<Loop, HTMLAudioElement>();
  private efeitos = new Map<Efeito, HTMLAudioElement>();
  private desejados: Loop[] = [];
  private ouvintes = new Set<(ligado: boolean) => void>();

  constructor() {
    try {
      this.ligado = localStorage.getItem(CHAVE) === '1';
    } catch {
      this.ligado = false;
    }
  }

  private loop(nome: Loop) {
    let a = this.loops.get(nome);
    if (!a) {
      a = new Audio(url(`sons/${nome}.mp3`));
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      this.loops.set(nome, a);
    }
    return a;
  }

  /** Troca o som ambiente com fade cruzado. */
  ambiente(nomes: Loop[]) {
    this.desejados = nomes;
    if (!this.ligado) return;
    for (const [nome, a] of this.loops) {
      if (!nomes.includes(nome)) {
        gsap.to(a, { volume: 0, duration: 2.2, ease: 'power1.out', onComplete: () => a.pause() });
      }
    }
    for (const nome of nomes) {
      const a = this.loop(nome);
      gsap.killTweensOf(a);
      a.play().catch(() => {});
      gsap.to(a, { volume: VOLUME_LOOP[nome], duration: 3, ease: 'power1.inOut' });
    }
  }

  tocar(nome: Efeito, volume = 1) {
    if (!this.ligado) return;
    let base = this.efeitos.get(nome);
    if (!base) {
      base = new Audio(url(`sons/${nome}.mp3`));
      base.preload = 'auto';
      this.efeitos.set(nome, base);
    }
    const a = base.cloneNode(true) as HTMLAudioElement;
    a.volume = Math.min(1, VOLUME_EFEITO[nome] * volume);
    a.play().catch(() => {});
  }

  alternar(ligar = !this.ligado) {
    this.ligado = ligar;
    try {
      localStorage.setItem(CHAVE, ligar ? '1' : '0');
    } catch {
      /* navegador sem armazenamento */
    }
    if (ligar) {
      this.ambiente(this.desejados);
    } else {
      for (const a of this.loops.values()) {
        gsap.to(a, { volume: 0, duration: 0.6, onComplete: () => a.pause() });
      }
    }
    this.ouvintes.forEach((f) => f(ligar));
  }

  ouvir(f: (ligado: boolean) => void) {
    this.ouvintes.add(f);
    return () => {
      this.ouvintes.delete(f);
    };
  }
}

export const som = new Mesa();
