// npm run imagens            → converte as imagens novas ou alteradas de originais/
// npm run imagens -- --tudo  → reconverte todas
import fs from 'node:fs';
import path from 'node:path';
import { converterTudo, SAIDA } from './imagens-lib.mjs';

const forcar = process.argv.includes('--tudo');
const feitos = await converterTudo({ forcar });
if (feitos.length === 0) {
  console.log('Nenhuma imagem nova em originais/.');
} else {
  for (const f of feitos) {
    const kb = Math.round(fs.statSync(path.join(SAIDA, '..', f)).size / 1024);
    console.log(`✓ public/${f} (${kb} KB)`);
  }
}
