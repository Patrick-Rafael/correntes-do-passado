// Plugin do Vite que só existe no `npm run admin` / `npm run dev`.
// Dá ao painel de administração acesso aos arquivos do projeto:
// salvar os dados, enviar imagens (já convertidas para WebP) e publicar no GitHub.
// Nada disso vai para o site publicado.
import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
// @ts-expect-error módulo JS sem tipos
import { converter, slug, ORIGINAIS, RAIZ } from './imagens-lib.mjs';

const DADOS = path.join(RAIZ, 'src', 'data');
const ARQUIVOS = ['locais', 'npcs', 'investigadores'] as const;

function lerCorpo(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const partes: Buffer[] = [];
    req.on('data', (p: Buffer) => partes.push(p));
    req.on('end', () => resolve(Buffer.concat(partes)));
    req.on('error', reject);
  });
}

function responder(res: ServerResponse, status: number, corpo: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(corpo));
}

function git(...args: string[]) {
  return execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

export function adminLocal(): Plugin {
  return {
    name: 'admin-local',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rota = req.url?.match(/__admin\/(\w+)/)?.[1];
        if (!rota) return next();
        try {
          if (rota === 'dados' && req.method === 'POST') {
            const dados = JSON.parse((await lerCorpo(req)).toString('utf8'));
            for (const nome of ARQUIVOS) {
              if (!Array.isArray(dados[nome])) throw new Error(`Faltou a lista "${nome}".`);
              fs.writeFileSync(path.join(DADOS, `${nome}.json`), JSON.stringify(dados[nome], null, 2) + '\n');
            }
            return responder(res, 200, { ok: true });
          }

          if (rota === 'imagem' && req.method === 'POST') {
            const url = new URL(req.url!, 'http://local');
            const tipo = url.searchParams.get('tipo');
            const nome = slug(url.searchParams.get('nome') || '');
            if (!['locais', 'retratos', 'mapa'].includes(tipo || '') || !nome) {
              throw new Error('Envio de imagem sem tipo ou nome.');
            }
            const ext = ({ 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' } as Record<string, string>)[
              req.headers['content-type'] || ''
            ];
            if (!ext) throw new Error('Formato não aceito. Use PNG, JPG ou WebP.');
            const pasta = tipo === 'mapa' ? ORIGINAIS : path.join(ORIGINAIS, tipo!);
            fs.mkdirSync(pasta, { recursive: true });
            const destino = path.join(pasta, `${tipo === 'mapa' ? 'mapa' : nome}${ext}`);
            fs.writeFileSync(destino, await lerCorpo(req));
            const caminho = await converter(destino, tipo);
            return responder(res, 200, { ok: true, caminho });
          }

          if (rota === 'publicar' && req.method === 'POST') {
            const { mensagem } = JSON.parse((await lerCorpo(req)).toString('utf8') || '{}');
            git('add', '-A');
            const mudou = git('status', '--porcelain').trim().length > 0;
            let saida = '';
            if (mudou) saida += git('commit', '-m', mensagem?.trim() || 'Atualiza o diário da campanha');
            saida += git('push');
            return responder(res, 200, { ok: true, mudou, saida });
          }

          if (rota === 'status') {
            let pendentes = '';
            try {
              pendentes = git('status', '--porcelain');
            } catch {
              /* sem git */
            }
            return responder(res, 200, { ok: true, pendentes: pendentes.trim().split('\n').filter(Boolean) });
          }

          return responder(res, 404, { ok: false, erro: 'Rota do admin desconhecida.' });
        } catch (e) {
          const err = e as Error & { stderr?: string };
          return responder(res, 500, { ok: false, erro: err.stderr || err.message });
        }
      });
    },
  };
}
