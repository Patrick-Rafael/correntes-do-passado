import { lazy, Suspense, useEffect, useState } from 'react';
import { acharLocal, explorado } from './dados';
import { navegar, useRota } from './rota';
import { NevoaProvider } from './componentes/Nevoa';
import { Granulado } from './componentes/Atmosfera';
import { Abertura } from './componentes/Abertura';
import { Mapa } from './componentes/Mapa';
import { LocalCena } from './componentes/LocalCena';
import { BotaoSom } from './componentes/BotaoSom';

// O admin só existe no computador do mestre (npm run admin). Não entra no site publicado.
const Admin = import.meta.env.DEV ? lazy(() => import('./admin/Admin')) : null;

export function App() {
  const rota = useRota();
  const [entrou, setEntrou] = useState(false);
  const [vindoDe, setVindoDe] = useState<string | null>(null);

  const local = rota.tipo === 'local' ? acharLocal(rota.id) : undefined;
  const abrirLocal = local && explorado(local) ? local : undefined;

  // Lembra o último local visitado: ao voltar, o mapa recua a partir dele.
  useEffect(() => {
    if (abrirLocal) setVindoDe(abrirLocal.id);
  }, [abrirLocal]);

  if (rota.tipo === 'admin' && Admin) {
    return (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    );
  }

  return (
    <NevoaProvider>
      {entrou &&
        (abrirLocal ? (
          <LocalCena key={abrirLocal.id} local={abrirLocal} aoVoltar={() => navegar('#/')} />
        ) : (
          <Mapa key="mapa" vindoDe={vindoDe} aoEntrar={(id) => navegar(`#/local/${id}`)} />
        ))}
      {!entrou && <Abertura aoEntrar={() => setEntrou(true)} />}
      {entrou && <BotaoSom />}
      <Granulado />
    </NevoaProvider>
  );
}
