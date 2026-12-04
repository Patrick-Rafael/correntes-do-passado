// Painel do mestre. Só roda no computador dele (npm run admin) e grava direto
// nos arquivos do projeto através do plugin do Vite (scripts/admin-plugin.ts).
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { investigadores as invIniciais, locais as locaisIniciais, npcs as npcsIniciais, url } from '../dados';
import type { Ambiente, EstadoRelacao, Investigador, Local, Npc } from '../tipos';
import { ESTADOS, ORDEM_ESTADOS } from '../componentes/Relacao';
import './admin.css';

interface Dados {
  locais: Local[];
  npcs: Npc[];
  investigadores: Investigador[];
}

type Aba = 'locais' | 'npcs' | 'investigadores' | 'publicar';

const API = `${import.meta.env.BASE_URL}__admin`;

const AMBIENTES: { valor: Ambiente | ''; rotulo: string }[] = [
  { valor: '', rotulo: 'Nenhum (só o som do mapa)' },
  { valor: 'cemiterio', rotulo: 'Vento e corvos' },
  { valor: 'hospital', rotulo: 'Zumbido de lâmpada fluorescente' },
  { valor: 'delegacia', rotulo: 'Rádio policial chiando' },
  { valor: 'estacao', rotulo: 'Trem distante' },
];

function slug(t: string) {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function idLivre(base: string, usados: string[]) {
  let id = slug(base) || 'novo';
  let n = 2;
  while (usados.includes(id)) id = `${slug(base)}-${n++}`;
  return id;
}

async function enviarImagem(arquivo: File, tipo: 'locais' | 'retratos', nome: string) {
  const r = await fetch(`${API}/imagem?tipo=${tipo}&nome=${encodeURIComponent(nome)}`, {
    method: 'POST',
    headers: { 'Content-Type': arquivo.type },
    body: arquivo,
  });
  const j = await r.json();
  if (!j.ok) throw new Error(j.erro);
  // Evita que o navegador mostre a versão antiga em cache.
  return j.caminho as string;
}

export default function Admin() {
  const [dados, setDados] = useState<Dados>(() =>
    structuredClone({ locais: locaisIniciais, npcs: npcsIniciais, investigadores: invIniciais }),
  );
  const [aba, setAba] = useState<Aba>('locais');
  const [sujo, setSujo] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    document.title = 'Admin · Correntes do Passado';
    document.body.classList.add('admin-body');
    return () => document.body.classList.remove('admin-body');
  }, []);

  useEffect(() => {
    const sair = (e: BeforeUnloadEvent) => {
      if (sujo) e.preventDefault();
    };
    window.addEventListener('beforeunload', sair);
    return () => window.removeEventListener('beforeunload', sair);
  }, [sujo]);

  const alterar = (fn: (d: Dados) => void) => {
    setDados((antes) => {
      const d = structuredClone(antes);
      fn(d);
      return d;
    });
    setSujo(true);
  };

  const salvar = async () => {
    const r = await fetch(`${API}/dados`, { method: 'POST', body: JSON.stringify(dados) });
    const j = await r.json();
    if (!j.ok) {
      setAviso({ tipo: 'erro', texto: `Não foi possível salvar: ${j.erro}` });
      return false;
    }
    setSujo(false);
    setAviso({ tipo: 'ok', texto: 'Alterações salvas nos arquivos do projeto.' });
    return true;
  };

  const subir = async (arquivo: File, tipo: 'locais' | 'retratos', nome: string) => {
    try {
      const caminho = await enviarImagem(arquivo, tipo, nome);
      setVersao((v) => v + 1);
      setAviso({ tipo: 'ok', texto: 'Imagem enviada e convertida. Salve para gravar a mudança.' });
      return caminho;
    } catch (e) {
      setAviso({ tipo: 'erro', texto: `A imagem não foi enviada: ${(e as Error).message}` });
      return null;
    }
  };

  return (
    <div className="admin">
      <header className="admin__topo">
        <div>
          <h1>Correntes do Passado</h1>
          <p>Painel do mestre. Nada daqui aparece no site publicado.</p>
        </div>
        <div className="admin__acoes-topo">
          <a href="#/" className="admin__link">
            Ver o site
          </a>
          <button className="admin__botao admin__botao--principal" onClick={salvar} disabled={!sujo}>
            {sujo ? 'Salvar alterações' : 'Tudo salvo'}
          </button>
        </div>
      </header>

      <nav className="admin__abas">
        {(
          [
            ['locais', 'Locais'],
            ['npcs', 'NPCs'],
            ['investigadores', 'Investigadores'],
            ['publicar', 'Publicar'],
          ] as [Aba, string][]
        ).map(([id, rotulo]) => (
          <button key={id} className={aba === id ? 'ativa' : ''} onClick={() => setAba(id)}>
            {rotulo}
          </button>
        ))}
      </nav>

      {aviso && (
        <p className={`admin__aviso admin__aviso--${aviso.tipo}`} onClick={() => setAviso(null)}>
          {aviso.texto}
        </p>
      )}

      {aba === 'locais' && <EditorLocais dados={dados} alterar={alterar} subir={subir} versao={versao} />}
      {aba === 'npcs' && <EditorNpcs dados={dados} alterar={alterar} subir={subir} versao={versao} />}
      {aba === 'investigadores' && <EditorInvestigadores dados={dados} alterar={alterar} subir={subir} versao={versao} />}
      {aba === 'publicar' && <Publicar sujo={sujo} salvar={salvar} />}
    </div>
  );
}

interface EditorProps {
  dados: Dados;
  alterar: (fn: (d: Dados) => void) => void;
  subir: (arquivo: File, tipo: 'locais' | 'retratos', nome: string) => Promise<string | null>;
  versao: number;
}

function Campo({ rotulo, dica, children }: { rotulo: string; dica?: string; children: ReactNode }) {
  return (
    <label className="campo">
      <span className="campo__rotulo">{rotulo}</span>
      {children}
      {dica && <span className="campo__dica">{dica}</span>}
    </label>
  );
}

function Lista<T extends { id: string; nome: string }>({
  itens,
  selecionado,
  aoEscolher,
  aoCriar,
  rotuloNovo,
  marca,
}: {
  itens: T[];
  selecionado: string | null;
  aoEscolher: (id: string) => void;
  aoCriar: () => void;
  rotuloNovo: string;
  marca?: (i: T) => string | null;
}) {
  return (
    <aside className="lista">
      <button className="admin__botao" onClick={aoCriar}>
        + {rotuloNovo}
      </button>
      <ul>
        {itens.map((i) => (
          <li key={i.id}>
            <button className={selecionado === i.id ? 'ativo' : ''} onClick={() => aoEscolher(i.id)}>
              <span>{i.nome}</span>
              {marca?.(i) && <small>{marca(i)}</small>}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

const comVersao = (caminho: string, v: number) => `${url(caminho)}?v=${v}`;

function EnvioImagem({
  atual,
  aoEnviar,
  aoRemover,
  rotuloRemover,
  versao,
}: {
  atual: string | null;
  aoEnviar: (f: File) => void;
  aoRemover?: () => void;
  rotuloRemover?: string;
  versao: number;
}) {
  return (
    <div className="envio">
      {atual && <img src={comVersao(atual, versao)} alt="" />}
      <div className="envio__acoes">
        <label className="admin__botao">
          {atual ? 'Trocar imagem' : 'Enviar imagem'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) aoEnviar(f);
              e.target.value = '';
            }}
          />
        </label>
        {atual && aoRemover && (
          <button className="admin__botao admin__botao--fraco" onClick={aoRemover}>
            {rotuloRemover ?? 'Remover imagem'}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Locais ---------- */

function EditorLocais({ dados, alterar, subir, versao }: EditorProps) {
  const [sel, setSel] = useState<string | null>(dados.locais[0]?.id ?? null);
  const i = dados.locais.findIndex((l) => l.id === sel);
  const l = dados.locais[i];

  const mudar = (fn: (l: Local) => void) => alterar((d) => fn(d.locais[i]));

  const criar = () => {
    const id = idLivre('novo local', dados.locais.map((x) => x.id));
    alterar((d) => d.locais.push({ id, nome: 'Novo local', imagem: null, x: 50, y: 50, descricao: '', npcs: [] }));
    setSel(id);
  };

  return (
    <section className="editor">
      <Lista
        itens={dados.locais}
        selecionado={sel}
        aoEscolher={setSel}
        aoCriar={criar}
        rotuloNovo="Novo local"
        marca={(x) => (!x.imagem ? 'não explorado' : x.rascunho ? 'rascunho' : null)}
      />
      {l ? (
        <div className="formulario">
          <div className="duas-colunas">
            <Campo rotulo="Nome">
              <input value={l.nome} onChange={(e) => mudar((x) => void (x.nome = e.target.value))} />
            </Campo>
            <Campo rotulo="Identificador" dica={`Aparece no link: #/local/${l.id}`}>
              <input
                value={l.id}
                onChange={(e) => {
                  const novo = slug(e.target.value);
                  if (!novo || dados.locais.some((x, j) => j !== i && x.id === novo)) return;
                  mudar((x) => void (x.id = novo));
                  setSel(novo);
                }}
              />
            </Campo>
          </div>

          <Campo rotulo="Foto do local" dica="Sem foto, o local aparece no mapa com cadeado, como não explorado.">
            <EnvioImagem
              atual={l.imagem}
              versao={versao}
              aoEnviar={async (f) => {
                const c = await subir(f, 'locais', l.id);
                if (c) mudar((x) => void (x.imagem = c));
              }}
              aoRemover={() => mudar((x) => void (x.imagem = null))}
              rotuloRemover="Tirar a foto (volta a não explorado)"
            />
          </Campo>

          <Campo rotulo="Posição no mapa" dica="Clique no mapa para mover o marcador.">
            <PosicaoMapa x={l.x} y={l.y} aoMudar={(x, y) => mudar((loc) => Object.assign(loc, { x, y }))} />
          </Campo>

          <Campo rotulo="Descrição" dica="Deixe uma linha em branco entre parágrafos.">
            <textarea rows={8} value={l.descricao} onChange={(e) => mudar((x) => void (x.descricao = e.target.value))} />
          </Campo>

          <div className="duas-colunas">
            <Campo rotulo="Som ambiente">
              <select
                value={l.ambiente ?? ''}
                onChange={(e) => mudar((x) => void (x.ambiente = (e.target.value || undefined) as Ambiente | undefined))}
              >
                {AMBIENTES.map((a) => (
                  <option key={a.valor} value={a.valor}>
                    {a.rotulo}
                  </option>
                ))}
              </select>
            </Campo>
            <div className="marcadores">
              <label>
                <input type="checkbox" checked={!!l.chuva} onChange={(e) => mudar((x) => void (x.chuva = e.target.checked))} />
                Chove neste local
              </label>
              <label>
                <input type="checkbox" checked={!!l.rascunho} onChange={(e) => mudar((x) => void (x.rascunho = e.target.checked))} />
                Texto provisório (só você vê esta marca)
              </label>
            </div>
          </div>

          <Campo rotulo="NPCs neste local">
            <div className="caixas">
              {dados.npcs.length === 0 && <span className="campo__dica">Cadastre NPCs na aba NPCs.</span>}
              {dados.npcs.map((n) => (
                <label key={n.id}>
                  <input
                    type="checkbox"
                    checked={l.npcs.includes(n.id)}
                    onChange={(e) =>
                      mudar((x) => {
                        x.npcs = e.target.checked ? [...x.npcs, n.id] : x.npcs.filter((id) => id !== n.id);
                      })
                    }
                  />
                  {n.nome}
                </label>
              ))}
            </div>
          </Campo>

          <button
            className="admin__botao admin__botao--perigo"
            onClick={() => {
              if (!confirm(`Excluir "${l.nome}"? A foto original continua na pasta originais/.`)) return;
              alterar((d) => d.locais.splice(i, 1));
              setSel(dados.locais.find((x) => x.id !== l.id)?.id ?? null);
            }}
          >
            Excluir local
          </button>
        </div>
      ) : (
        <p className="vazio">Escolha um local na lista ou crie um novo.</p>
      )}
    </section>
  );
}

function PosicaoMapa({ x, y, aoMudar }: { x: number; y: number; aoMudar: (x: number, y: number) => void }) {
  return (
    <div
      className="posicao"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const nx = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
        const ny = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;
        aoMudar(nx, ny);
      }}
    >
      <img src={url('img/mapa.webp')} alt="Mapa" draggable={false} />
      <span className="posicao__marca" style={{ left: `${x}%`, top: `${y}%` }} />
    </div>
  );
}

/* ---------- NPCs ---------- */

function EditorNpcs({ dados, alterar, subir, versao }: EditorProps) {
  const [sel, setSel] = useState<string | null>(dados.npcs[0]?.id ?? null);
  const i = dados.npcs.findIndex((n) => n.id === sel);
  const n = dados.npcs[i];
  const mudar = (fn: (n: Npc) => void) => alterar((d) => fn(d.npcs[i]));

  const criar = () => {
    const id = idLivre('novo npc', dados.npcs.map((x) => x.id));
    alterar((d) => d.npcs.push({ id, nome: 'Novo NPC', retrato: null, descricao: '', relacoes: [], foco: '50% 30%' }));
    setSel(id);
  };

  const relacao = (invId: string) => n?.relacoes.find((r) => r.investigador === invId);

  const mudarRelacao = (invId: string, campo: 'estado' | 'nota', valor: string) =>
    mudar((x) => {
      let r = x.relacoes.find((r) => r.investigador === invId);
      if (!r) {
        r = { investigador: invId, estado: 'desconhecido', nota: '' };
        x.relacoes.push(r);
      }
      if (campo === 'estado') r.estado = valor as EstadoRelacao;
      else r.nota = valor;
    });

  return (
    <section className="editor">
      <Lista
        itens={dados.npcs}
        selecionado={sel}
        aoEscolher={setSel}
        aoCriar={criar}
        rotuloNovo="Novo NPC"
        marca={(x) => (x.rascunho ? 'rascunho' : null)}
      />
      {n ? (
        <div className="formulario">
          <div className="duas-colunas">
            <Campo rotulo="Nome">
              <input value={n.nome} onChange={(e) => mudar((x) => void (x.nome = e.target.value))} />
            </Campo>
            <Campo rotulo="Ocupação" dica="Ex.: Escrivão da Polícia Civil">
              <input value={n.ocupacao ?? ''} onChange={(e) => mudar((x) => void (x.ocupacao = e.target.value))} />
            </Campo>
          </div>

          <Campo rotulo="Retrato" dica="Sem retrato, aparece uma silhueta apagada. Clique na foto para escolher o ponto que fica no centro do recorte.">
            <div className="retrato-editor">
              {n.retrato && <Foco src={n.retrato} foco={n.foco} versao={versao} aoMudar={(f) => mudar((x) => void (x.foco = f))} />}
              <EnvioImagem
                atual={null}
                versao={versao}
                aoEnviar={async (f) => {
                  const c = await subir(f, 'retratos', n.id);
                  if (c) mudar((x) => void (x.retrato = c));
                }}
              />
              {n.retrato && (
                <button className="admin__botao admin__botao--fraco" onClick={() => mudar((x) => void (x.retrato = null))}>
                  Voltar para a silhueta
                </button>
              )}
            </div>
          </Campo>

          <Campo rotulo="Descrição">
            <textarea rows={6} value={n.descricao} onChange={(e) => mudar((x) => void (x.descricao = e.target.value))} />
          </Campo>

          <fieldset className="relacoes">
            <legend>Relação com os investigadores</legend>
            {dados.investigadores.map((inv) => (
              <div key={inv.id} className="relacoes__linha">
                <strong>{inv.nome}</strong>
                <select value={relacao(inv.id)?.estado ?? 'desconhecido'} onChange={(e) => mudarRelacao(inv.id, 'estado', e.target.value)}>
                  {ORDEM_ESTADOS.map((s) => (
                    <option key={s} value={s}>
                      {ESTADOS[s].rotulo}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Nota curta (opcional)"
                  value={relacao(inv.id)?.nota ?? ''}
                  onChange={(e) => mudarRelacao(inv.id, 'nota', e.target.value)}
                />
              </div>
            ))}
          </fieldset>

          <Campo rotulo="Aparece nos locais">
            <div className="caixas">
              {dados.locais.map((l, j) => (
                <label key={l.id}>
                  <input
                    type="checkbox"
                    checked={l.npcs.includes(n.id)}
                    onChange={(e) =>
                      alterar((d) => {
                        const loc = d.locais[j];
                        loc.npcs = e.target.checked ? [...loc.npcs, n.id] : loc.npcs.filter((id) => id !== n.id);
                      })
                    }
                  />
                  {l.nome}
                </label>
              ))}
            </div>
          </Campo>

          <label className="marcadores">
            <span>
              <input type="checkbox" checked={!!n.rascunho} onChange={(e) => mudar((x) => void (x.rascunho = e.target.checked))} /> Texto
              provisório (só você vê esta marca)
            </span>
          </label>

          <button
            className="admin__botao admin__botao--perigo"
            onClick={() => {
              if (!confirm(`Excluir "${n.nome}"? Ele também sai de todos os locais.`)) return;
              alterar((d) => {
                d.npcs.splice(i, 1);
                d.locais.forEach((l) => (l.npcs = l.npcs.filter((id) => id !== n.id)));
              });
              setSel(dados.npcs.find((x) => x.id !== n.id)?.id ?? null);
            }}
          >
            Excluir NPC
          </button>
        </div>
      ) : (
        <p className="vazio">Nenhum NPC ainda. Crie o primeiro.</p>
      )}
    </section>
  );
}

function Foco({ src, foco, versao, aoMudar }: { src: string; foco?: string; versao: number; aoMudar: (f: string) => void }) {
  const [fx, fy] = useMemo(() => (foco ?? '50% 50%').split(' ').map((v) => parseFloat(v)), [foco]);
  return (
    <div className="foco">
      <div
        className="foco__inteira"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = Math.round(((e.clientX - r.left) / r.width) * 100);
          const y = Math.round(((e.clientY - r.top) / r.height) * 100);
          aoMudar(`${x}% ${y}%`);
        }}
      >
        <img src={comVersao(src, versao)} alt="" draggable={false} />
        <span className="posicao__marca" style={{ left: `${fx}%`, top: `${fy}%` }} />
      </div>
      <div className="foco__recorte">
        <img src={comVersao(src, versao)} alt="Como o recorte aparece no site" style={{ objectPosition: foco }} />
        <span>Recorte no site</span>
      </div>
    </div>
  );
}

/* ---------- Investigadores ---------- */

function EditorInvestigadores({ dados, alterar, subir, versao }: EditorProps) {
  const [sel, setSel] = useState<string | null>(dados.investigadores[0]?.id ?? null);
  const i = dados.investigadores.findIndex((x) => x.id === sel);
  const inv = dados.investigadores[i];
  const mudar = (fn: (x: Investigador) => void) => alterar((d) => fn(d.investigadores[i]));

  const criar = () => {
    const id = idLivre('novo investigador', dados.investigadores.map((x) => x.id));
    alterar((d) => d.investigadores.push({ id, nome: 'Novo investigador', retrato: null, foco: '50% 30%' }));
    setSel(id);
  };

  return (
    <section className="editor">
      <Lista itens={dados.investigadores} selecionado={sel} aoEscolher={setSel} aoCriar={criar} rotuloNovo="Novo investigador" />
      {inv ? (
        <div className="formulario">
          <Campo rotulo="Nome">
            <input value={inv.nome} onChange={(e) => mudar((x) => void (x.nome = e.target.value))} />
          </Campo>
          <Campo rotulo="Retrato" dica="Clique na foto para escolher o ponto que fica no centro do recorte (o rosto).">
            <div className="retrato-editor">
              {inv.retrato && <Foco src={inv.retrato} foco={inv.foco} versao={versao} aoMudar={(f) => mudar((x) => void (x.foco = f))} />}
              <EnvioImagem
                atual={null}
                versao={versao}
                aoEnviar={async (f) => {
                  const c = await subir(f, 'retratos', inv.id);
                  if (c) mudar((x) => void (x.retrato = c));
                }}
              />
            </div>
          </Campo>
          <button
            className="admin__botao admin__botao--perigo"
            onClick={() => {
              if (!confirm(`Excluir "${inv.nome}"? As relações dos NPCs com esse investigador também são apagadas.`)) return;
              alterar((d) => {
                d.investigadores.splice(i, 1);
                d.npcs.forEach((n) => (n.relacoes = n.relacoes.filter((r) => r.investigador !== inv.id)));
              });
              setSel(dados.investigadores.find((x) => x.id !== inv.id)?.id ?? null);
            }}
          >
            Excluir investigador
          </button>
        </div>
      ) : (
        <p className="vazio">Nenhum investigador. Crie o primeiro.</p>
      )}
    </section>
  );
}

/* ---------- Publicar ---------- */

function Publicar({ sujo, salvar }: { sujo: boolean; salvar: () => Promise<boolean> }) {
  const [mensagem, setMensagem] = useState('');
  const [pendentes, setPendentes] = useState<string[]>([]);
  const [estado, setEstado] = useState<'parado' | 'publicando' | 'ok' | 'erro'>('parado');
  const [saida, setSaida] = useState('');

  const atualizar = () =>
    fetch(`${API}/status`)
      .then((r) => r.json())
      .then((j) => setPendentes(j.pendentes ?? []))
      .catch(() => {});

  useEffect(() => {
    atualizar();
  }, []);

  const publicar = async () => {
    setEstado('publicando');
    setSaida('');
    if (sujo && !(await salvar())) {
      setEstado('erro');
      return;
    }
    const r = await fetch(`${API}/publicar`, { method: 'POST', body: JSON.stringify({ mensagem }) });
    const j = await r.json();
    setEstado(j.ok ? 'ok' : 'erro');
    setSaida(j.ok ? j.saida : j.erro);
    if (j.ok) setMensagem('');
    atualizar();
  };

  return (
    <section className="publicar">
      <p>
        Publicar envia tudo para o GitHub. O site se atualiza sozinho em cerca de 1 a 2 minutos. Alterações não salvas são
        salvas antes.
      </p>
      <Campo rotulo="O que mudou?" dica="Ex.: Adiciona a Igreja e o Padre Joaquim">
        <input value={mensagem} onChange={(e) => setMensagem(e.target.value)} placeholder="Atualiza o diário da campanha" />
      </Campo>
      <div className="publicar__pendentes">
        <strong>{pendentes.length === 0 ? 'Nenhum arquivo alterado desde a última publicação.' : 'Arquivos alterados:'}</strong>
        <ul>
          {pendentes.map((p) => (
            <li key={p}>
              <code>{p}</code>
            </li>
          ))}
        </ul>
      </div>
      <button className="admin__botao admin__botao--principal" onClick={publicar} disabled={estado === 'publicando'}>
        {estado === 'publicando' ? 'Publicando…' : 'Publicar'}
      </button>
      {estado === 'ok' && <p className="admin__aviso admin__aviso--ok">Publicado. O site atualiza em 1 a 2 minutos.</p>}
      {estado === 'erro' && <p className="admin__aviso admin__aviso--erro">A publicação falhou. Veja a mensagem abaixo.</p>}
      {saida && <pre className="publicar__saida">{saida}</pre>}
    </section>
  );
}
