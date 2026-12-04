// npm run sons → corta, normaliza e comprime os sons de sons-brutos/ para public/sons/.
// Os brutos são as prévias HQ do Freesound (todas CC0); a lista com autores está no README.
// Loops ganham uma emenda com crossfade para tocar sem "clique" ao reiniciar.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRUTOS = path.join(RAIZ, 'sons-brutos');
const SAIDA = path.join(RAIZ, 'public', 'sons');

// inicio e duracao em segundos; x = duração do crossfade da emenda do loop.
const LOOPS = {
  chuva: { inicio: 2, duracao: 50, x: 4, lufs: -24 },
  zumbido: { inicio: 0, duracao: 24, x: 4, lufs: -26 },
  cemiterio: { inicio: 1, duracao: 60, x: 5, lufs: -26 },
  hospital: { inicio: 4, duracao: 50, x: 4, lufs: -30 },
  delegacia: { inicio: 20, duracao: 45, x: 4, lufs: -30 },
  estacao: { inicio: 40, duracao: 60, x: 5, lufs: -26 },
};

const EFEITOS = {
  tecla: { inicio: 0, duracao: 0.28, lufs: -20 },
  papel: { inicio: 6.8, duracao: 1.2, lufs: -22 },
  porta: { inicio: 0, duracao: 1.07, lufs: -20 },
  corrente: { inicio: 5.6, duracao: 1.8, lufs: -20 },
};

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);

fs.mkdirSync(SAIDA, { recursive: true });

for (const [nome, c] of Object.entries(LOOPS)) {
  const { inicio: a, duracao: L, x: X } = c;
  const filtro = [
    `[0]atrim=${a + L}:${a + L + X},asetpts=PTS-STARTPTS[cauda]`,
    `[0]atrim=${a}:${a + X},asetpts=PTS-STARTPTS[cabeca]`,
    `[cauda][cabeca]acrossfade=d=${X}:c1=qsin:c2=qsin[emenda]`,
    `[0]atrim=${a + X}:${a + L},asetpts=PTS-STARTPTS[corpo]`,
    `[emenda][corpo]concat=n=2:v=0:a=1,loudnorm=I=${c.lufs}:TP=-2:LRA=11,aresample=44100[s]`,
  ].join(';');
  ff(['-i', path.join(BRUTOS, `${nome}.mp3`), '-filter_complex', filtro, '-map', '[s]', '-ac', '1', '-b:a', '80k', path.join(SAIDA, `${nome}.mp3`)]);
  console.log(`✓ loop ${nome}`);
}

for (const [nome, c] of Object.entries(EFEITOS)) {
  const fim = Math.max(0.02, c.duracao - 0.08);
  ff([
    '-ss', String(c.inicio), '-t', String(c.duracao), '-i', path.join(BRUTOS, `${nome}.mp3`),
    '-af', `afade=t=in:d=0.01,afade=t=out:st=${fim}:d=0.08,loudnorm=I=${c.lufs}:TP=-1.5,aresample=44100`,
    '-ac', '1', '-b:a', '96k', path.join(SAIDA, `${nome}.mp3`),
  ]);
  console.log(`✓ efeito ${nome}`);
}

let total = 0;
for (const f of fs.readdirSync(SAIDA)) total += fs.statSync(path.join(SAIDA, f)).size;
console.log(`Total em public/sons: ${(total / 1024 / 1024).toFixed(2)} MB`);
