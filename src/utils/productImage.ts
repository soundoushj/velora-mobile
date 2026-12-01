// Decides where a product photo comes from. Pure logic (no React Native imports), so it is unit-tested.
//
// The API stores imageUrl as a RELATIVE path ("/assets/perfumes/dior-sauvage.jpg") that belongs to the Velora
// website (Vite), not to the Express API. We therefore:
//   1. use the photo BUNDLED in the app when the imageUrl is the catalogue's standard path (works offline, no host needed);
//   2. otherwise (an admin set a different image) download it from EXPO_PUBLIC_ASSET_BASE_URL + imageUrl, or use it as is if it is a full http(s) URL;
//   3. otherwise show the branded placeholder (never a random photo).

export type ImagePlan =
  | { kind: 'bundled'; slug: string }
  | { kind: 'remote'; uri: string }
  | { kind: 'placeholder' };

const STANDARD = (slug: string) => `/assets/perfumes/${slug}.jpg`;

export function planProductImage(
  slug: string,
  imageUrl: string | undefined,
  bundledSlugs: ReadonlySet<string>,
  assetBaseUrl: string,
): ImagePlan {
  const url = (imageUrl ?? '').trim();
  if (bundledSlugs.has(slug) && (url === '' || url === STANDARD(slug))) return { kind: 'bundled', slug };
  if (/^https?:\/\/[^\s<>"']+$/i.test(url)) return { kind: 'remote', uri: url };
  if (/^\/(?!\/)[\w\-./%]+$/.test(url) && assetBaseUrl) return { kind: 'remote', uri: `${assetBaseUrl}${url}` };
  if (bundledSlugs.has(slug)) return { kind: 'bundled', slug }; // relative path but no host configured: best effort
  return { kind: 'placeholder' };
}
