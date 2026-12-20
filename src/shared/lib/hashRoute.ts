import { useMemo, useSyncExternalStore } from 'react';

/**
 * GitHub Pages 沒有伺服器端路由改寫，所以使用 hash 路由（#/item/<id>），
 * 重新整理與分享連結都不會 404。
 */
export type Route = { name: 'home' } | { name: 'item'; id: string };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [head, rawId] = parts;
  if (head === 'item' && rawId) {
    try {
      return { name: 'item', id: decodeURIComponent(rawId) };
    } catch {
      return { name: 'home' }; // 網址編碼壞掉時回首頁
    }
  }
  return { name: 'home' };
}

export const homeHref = '#/';
export const itemHref = (id: string): string => `#/item/${encodeURIComponent(id)}`;

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => '',
  );
  return useMemo(() => parseHash(hash), [hash]);
}
