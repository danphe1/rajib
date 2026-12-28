/** Bundled PNG art has smaller WebP copies made by scripts/optimize-art.mjs. Uploads are resized by the server. */
export const ART_WIDTHS = [640, 1280];

export function imageSources(src: string): { src: string; srcSet?: string } {
  if (src.startsWith('/uploads/')) {
    return { src: `${src}?w=1600`, srcSet: [400, 800, 1600].map((w) => `${src}?w=${w} ${w}w`).join(', ') };
  }
  const art = /^\/art\/(.+)\.png$/.exec(src);
  if (!art) return { src };
  return { src: `/art/web/${art[1]}.webp`, srcSet: [...ART_WIDTHS.map((w) => `/art/web/${art[1]}-${w}.webp ${w}w`), `/art/web/${art[1]}.webp 2048w`].join(', ') };
}
