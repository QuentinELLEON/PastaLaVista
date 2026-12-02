import { useEffect, useState } from 'react';
import {
  favoriteDishKey,
  type FavoriteDishDto,
  type KioskLoginProof,
  type OrderLineInput,
} from '@pastalavista/shared';
import { favoriteApi } from '../../services/api';
import { useSession } from '../../state/SessionProvider';

type Credential = string | KioskLoginProof;
interface FavoriteList {
  credential: Credential;
  items: FavoriteDishDto[];
  error: boolean;
}

export function useFavorites() {
  const { state } = useSession();
  const credential = state.kioskLogin ?? state.sessionToken;
  const [list, setList] = useState<FavoriteList | null>(null);
  const [pending, setPending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const current = list?.credential === credential ? list : null;
  const items = current?.items ?? [];

  useEffect(() => {
    if (!credential) return;
    let cancelled = false;
    favoriteApi
      .list(credential)
      .then((items) => {
        if (!cancelled) setList({ credential, items, error: false });
      })
      .catch(() => {
        if (!cancelled) setList({ credential, items: [], error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [credential, attempt]);

  const isFavorite = (line: OrderLineInput) =>
    items.some((item) => favoriteDishKey(item.line) === favoriteDishKey(line));

  async function toggle(line: OrderLineInput) {
    if (!credential || !current || pending) return;
    setPending(true);
    const { productId, extraXl, options } = line;
    try {
      const items = await favoriteApi.set(credential, {
        line: { productId, extraXl, options, quantity: 1 },
        selected: !isFavorite(line),
      });
      setList({ credential, items, error: false });
    } catch {
      setList((list) => (list?.credential === credential ? { ...list, error: true } : list));
    } finally {
      setPending(false);
    }
  }

  return {
    items,
    authorized: !!credential,
    loading: !!credential && !current,
    busy: pending,
    error: current?.error ?? false,
    isFavorite,
    toggle,
    retry: () => {
      setList(null);
      setAttempt((value) => value + 1);
    },
  };
}
