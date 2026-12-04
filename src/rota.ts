import { useEffect, useState } from 'react';

export type Rota = { tipo: 'mapa' } | { tipo: 'local'; id: string } | { tipo: 'admin' };

function lerRota(): Rota {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [primeiro, segundo] = h.split('/');
  if (primeiro === 'local' && segundo) return { tipo: 'local', id: decodeURIComponent(segundo) };
  if (primeiro === 'admin') return { tipo: 'admin' };
  return { tipo: 'mapa' };
}

export function navegar(destino: '#/' | `#/local/${string}` | '#/admin') {
  if (window.location.hash === destino) return;
  window.location.hash = destino;
}

export function useRota() {
  const [rota, setRota] = useState<Rota>(lerRota);
  useEffect(() => {
    const aoMudar = () => setRota(lerRota());
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  return rota;
}
