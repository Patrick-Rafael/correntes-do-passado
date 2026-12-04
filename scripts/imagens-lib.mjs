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
  return path.relative(path.join(RAIZ, 'public'), destino).split(path.sep).join('/');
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
  return feitos;
}
