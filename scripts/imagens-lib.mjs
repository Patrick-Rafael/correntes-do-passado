// Converte imagens originais (PNG/JPEG) em WebP leves para o site.
// Usado pelo comando `npm run imagens` e pelo admin local.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ORIGINAIS = path.join(RAIZ, 'originais');
export const SAIDA = path.join(RAIZ, 'public', 'img');

// Largura máxima e qualidade por tipo de imagem.
const PERFIS = {
  mapa: { largura: 2400, qualidade: 82 },
  locais: { largura: 1920, qualidade: 78 },
  retratos: { largura: 900, qualidade: 80 },
};

const EXTENSOES = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export function slug(texto) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Converte um arquivo original. Retorna o caminho público (ex.: img/locais/cemiterio.webp). */
export async function converter(arquivo, tipo) {
  const perfil = PERFIS[tipo];
  if (!perfil) throw new Error(`Tipo de imagem desconhecido: ${tipo}`);
  const nome = slug(path.parse(arquivo).name);
  const destinoDir = tipo === 'mapa' ? SAIDA : path.join(SAIDA, tipo);
  fs.mkdirSync(destinoDir, { recursive: true });
  const destino = path.join(destinoDir, `${nome}.webp`);
  await sharp(arquivo)
    .rotate()
    .resize({ width: perfil.largura, withoutEnlargement: true })
    .webp({ quality: perfil.qualidade, effort: 5 })
    .toFile(destino);
  if (tipo === 'mapa') await gerarAbertura(arquivo);
  return path.relative(path.join(RAIZ, 'public'), destino).split(path.sep).join('/');
}

/**
 * Fundo da tela de abertura: o próprio mapa, já desfocado, escuro e dessaturado.
 * Fazer isso aqui, e não com `filter` no CSS, poupa o celular de refazer o filtro a cada quadro.
 */
async function gerarAbertura(mapa) {
  await sharp(mapa)
    .resize({ width: 1400 })
    .blur(3)
    .modulate({ brightness: 0.28, saturation: 0.45 })
    .webp({ quality: 70 })
    .toFile(path.join(SAIDA, 'abertura.webp'));
}

/**
 * A textura de névoa (Pixabay) tem fundo cinza e por isso precisava de `mix-blend-mode: screen`.
 * Aqui ela vira névoa clara com transparência, já desfocada, em duas versões:
 * - nevoa-alfa.webp: a imagem inteira, para o véu das transições;
 * - nevoa-ladrilho.webp: com as bordas esquerda e direita fundidas, para repetir na horizontal sem emenda.
 */
export async function derivarNevoa() {
  const fonte = path.join(SAIDA, 'objetos', 'nevoa.webp');
  if (!fs.existsSync(fonte)) return;
  const cinza = async (w, sigma) => {
    const { data, info } = await sharp(fonte).resize({ width: w }).blur(sigma).greyscale().raw().toBuffer({ resolveWithObject: true });
    return { data, w: info.width, h: info.height };
  };
  // Funde as bordas: o começo da imagem passa a conter, em fade, o pedaço que sobrou do fim.
  const emendar = ({ data, w, h }) => {
    const o = Math.round(w * 0.3);
    const W = w - o;
    const out = Buffer.alloc(W * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < W; x++) {
        const t = x < o ? x / o : 1;
        out[y * W + x] = Math.round(data[y * w + x] * t + (x < o ? data[y * w + W + x] * (1 - t) : 0));
      }
    }
    return { data: out, w: W, h };
  };
  const rgba = ({ data, w, h }) => {
    const out = Buffer.alloc(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      out[i * 4] = 206;
      out[i * 4 + 1] = 212;
      out[i * 4 + 2] = 204;
      out[i * 4 + 3] = Math.max(0, Math.min(255, (data[i] - 50) * 1.8));
    }
    return sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 80, alphaQuality: 100 });
  };
  await rgba(await cinza(960, 4)).toFile(path.join(SAIDA, 'objetos', 'nevoa-alfa.webp'));
  await rgba(emendar(await cinza(900, 4))).toFile(path.join(SAIDA, 'objetos', 'nevoa-ladrilho.webp'));
}

/** Converte tudo o que estiver em originais/ e ainda não tiver versão web atualizada. */
export async function converterTudo({ forcar = false } = {}) {
  const tarefas = [];
  const mapa = ['mapa.png', 'mapa.jpg', 'mapa.jpeg', 'mapa.webp']
    .map((f) => path.join(ORIGINAIS, f))
    .find((f) => fs.existsSync(f));
  if (mapa) tarefas.push([mapa, 'mapa']);
  for (const tipo of ['locais', 'retratos']) {
    const dir = path.join(ORIGINAIS, tipo);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (EXTENSOES.has(path.extname(f).toLowerCase())) tarefas.push([path.join(dir, f), tipo]);
    }
  }
  const feitos = [];
  for (const [arquivo, tipo] of tarefas) {
    const nome = slug(path.parse(arquivo).name);
    const destino = tipo === 'mapa' ? path.join(SAIDA, `${nome}.webp`) : path.join(SAIDA, tipo, `${nome}.webp`);
    const atual =
      fs.existsSync(destino) && fs.statSync(destino).mtimeMs >= fs.statSync(arquivo).mtimeMs;
    if (atual && !forcar) continue;
    feitos.push(await converter(arquivo, tipo));
  }
  if (forcar || !fs.existsSync(path.join(SAIDA, 'objetos', 'nevoa-ladrilho.webp'))) await derivarNevoa();
  return feitos;
}
