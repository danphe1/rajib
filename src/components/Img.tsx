import type { ImgHTMLAttributes } from 'react';
import { imageSources } from '../../shared/images';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & { src: string; alt: string };
/** Serves the smallest suitable copy of an image. The complete picture is always kept. */
export function Img({ src, sizes = '(max-width: 700px) 100vw, 50vw', loading = 'lazy', ...rest }: Props) {
  const image = imageSources(src);
  return <img {...rest} src={image.src} srcSet={image.srcSet} sizes={image.srcSet ? sizes : undefined} loading={loading} decoding="async" />;
}
