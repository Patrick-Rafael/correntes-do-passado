// Sons da campanha. Todos são gravações reais de bibliotecas públicas (Freesound, CC0),
// tratadas por `npm run sons` e servidas de public/sons/. Se um arquivo faltar, o site
// segue em silêncio sem erro.
// Usa Web Audio: os loops tocam sem emenda audível e os efeitos saem sem atraso.
import { url } from './dados';

export type Loop = 'chuva' | 'zumbido' | 'cemiterio' | 'hospital' | 'delegacia' | 'estacao';
export type Efeito = 'tecla' | 'papel' | 'porta' | 'corrente';
type Nome = Loop | Efeito;

const VOLUME_LOOP: Record<Loop, number> = {
  chuva: 0.5,
  zumbido: 0.35,
  cemiterio: 0.7,
  hospital: 0.55,
  delegacia: 0.4,
  estacao: 0.6,
};

const VOLUME_EFEITO: Record<Efeito, number> = {
  tecla: 0.22,
  papel: 0.55,
  porta: 0.6,
  corrente: 0.6,
};

const CHAVE = 'cdp:som';
// Pula o silêncio que o codificador MP3 deixa nas pontas, para o loop não "piscar".
const MARGEM = 0.03;

class Mesa {
  ligado = false;
  private ctx: AudioContext | null = null;
  private mestre: GainNode | null = null;
  private buffers = new Map<Nome, Promise<AudioBuffer | null>>();
  private loops = new Map<Loop, { fonte: AudioBufferSourceNode; ganho: GainNode }>();
  private desejados: Loop[] = [];
  private ouvintes = new Set<(ligado: boolean) => void>();

  constructor() {
    try {
      this.ligado = localStorage.getItem(CHAVE) === '1';
    } catch {
      this.ligado = false;
    }
    // Navegadores só liberam áudio depois de um gesto: retoma no primeiro toque.
    window.addEventListener('pointerdown', () => this.ctx?.state === 'suspended' && void this.ctx.resume(), { passive: true });
  }

  private contexto() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.mestre = this.ctx.createGain();
      this.mestre.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private carregar(nome: Nome) {
    let p = this.buffers.get(nome);
    if (!p) {
      const ctx = this.contexto();
      p = fetch(url(`sons/${nome}.mp3`))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
        .then((b) => ctx.decodeAudioData(b))
        .catch(() => null);
      this.buffers.set(nome, p);
    }
    return p;
  }

  private parar(nome: Loop, duracao: number) {
    const l = this.loops.get(nome);
    if (!l || !this.ctx) return;
    const t = this.ctx.currentTime;
    l.ganho.gain.cancelScheduledValues(t);
    l.ganho.gain.setValueAtTime(l.ganho.gain.value, t);
    l.ganho.gain.linearRampToValueAtTime(0, t + duracao);
    l.fonte.stop(t + duracao + 0.05);
    this.loops.delete(nome);
  }

  /** Troca o som ambiente com fade cruzado. */
  ambiente(nomes: Loop[]) {
    this.desejados = nomes;
    if (!this.ligado) return;
    const ctx = this.contexto();
    for (const nome of [...this.loops.keys()]) if (!nomes.includes(nome)) this.parar(nome, 2.4);
    for (const nome of nomes) {
      if (this.loops.has(nome)) continue;
      void this.carregar(nome).then((buf) => {
        if (!buf || !this.ligado || !this.desejados.includes(nome) || this.loops.has(nome)) return;
        const fonte = ctx.createBufferSource();
        fonte.buffer = buf;
        fonte.loop = true;
        fonte.loopStart = MARGEM;
        fonte.loopEnd = buf.duration - MARGEM;
        const ganho = ctx.createGain();
        ganho.gain.value = 0;
        fonte.connect(ganho).connect(this.mestre!);
        // Começa num ponto aleatório para a cidade não soar igual toda vez.
        fonte.start(0, MARGEM + Math.random() * (buf.duration - 2 * MARGEM));
        ganho.gain.linearRampToValueAtTime(VOLUME_LOOP[nome], ctx.currentTime + 3);
        this.loops.set(nome, { fonte, ganho });
      });
    }
  }

  tocar(nome: Efeito, volume = 1) {
    if (!this.ligado) return;
    const ctx = this.contexto();
    void this.carregar(nome).then((buf) => {
      if (!buf) return;
      const fonte = ctx.createBufferSource();
      fonte.buffer = buf;
      fonte.playbackRate.value = nome === 'tecla' ? 0.92 + Math.random() * 0.16 : 1;
      const ganho = ctx.createGain();
      ganho.gain.value = Math.min(1, VOLUME_EFEITO[nome] * volume);
      fonte.connect(ganho).connect(this.mestre!);
      fonte.start();
    });
  }

  alternar(ligar = !this.ligado) {
    this.ligado = ligar;
    try {
      localStorage.setItem(CHAVE, ligar ? '1' : '0');
    } catch {
      /* navegador sem armazenamento */
    }
    if (ligar) {
      this.contexto();
      (['tecla', 'papel', 'porta', 'corrente'] as Efeito[]).forEach((e) => void this.carregar(e));
      this.ambiente(this.desejados);
    } else {
      for (const nome of [...this.loops.keys()]) this.parar(nome, 0.6);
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
