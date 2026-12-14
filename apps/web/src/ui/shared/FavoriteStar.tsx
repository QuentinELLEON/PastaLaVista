import { useT } from '../../state/SessionProvider';
import { Button } from './Button';

interface Props {
  name: string;
  selected: boolean;
  onToggle: () => void;
  disabled: boolean;
  kiosk?: boolean;
}

export function FavoriteStar({ name, selected, onToggle, disabled, kiosk = false }: Props) {
  const t = useT();
  const minSize = kiosk ? 72 : 44;
  return (
    <Button
      disabled={disabled}
      aria-label={t('favorites.star', { name })}
      aria-pressed={selected}
      title={t(selected ? 'favorites.remove' : 'favorites.add')}
      onClick={onToggle}
      style={{
        minWidth: minSize,
        minHeight: minSize,
        padding: 8,
        fontSize: kiosk ? 'var(--title-42)' : 'var(--text-26)',
      }}
    >
      <span aria-hidden="true">{selected ? '★' : '☆'}</span>
    </Button>
  );
}
