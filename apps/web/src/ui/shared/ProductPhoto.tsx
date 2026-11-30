/** Photos des produits : une par identifiant, en 4:3 et allégées (sources dans assets/products/CREDITS.md). */
const FILES = import.meta.glob<string>('../../assets/products/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const PHOTO_BY_PRODUCT = new Map(
  Object.entries(FILES).map(([path, url]) => [
    path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')),
    url,
  ]),
);

/** Dimensions réelles des fichiers : le navigateur réserve la place avant le chargement. */
const PHOTO_WIDTH_PX = 560;
const PHOTO_HEIGHT_PX = 420;
const DEFAULT_THUMB_PX = 112;

export function photoUrl(productId: string): string | undefined {
  return PHOTO_BY_PRODUCT.get(productId);
}

interface Props {
  productId: string;
  /** « thumb » : vignette carrée ; « cover » : remplit le cadre d'une tuile ; « hero » : grand médaillon. */
  variant?: 'thumb' | 'cover' | 'hero';
  /** Côté de la vignette ou du médaillon, en pixels CSS. */
  size?: number;
}

/** Image décorative (alt vide) : le nom du produit est toujours écrit à côté. */
export function ProductPhoto({ productId, variant = 'thumb', size = DEFAULT_THUMB_PX }: Props) {
  const url = photoUrl(productId);
  const box = variant === 'cover' ? undefined : { width: size, height: size };
  const className = `photo photo--${variant}`;
  // Produit sans photo : un emplacement neutre, plutôt que la photo d'un autre plat
  if (!url) return <span className={className} style={box} aria-hidden="true" />;
  return (
    <img
      className={className}
      style={box}
      src={url}
      alt=""
      width={PHOTO_WIDTH_PX}
      height={PHOTO_HEIGHT_PX}
      loading={variant === 'hero' ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
