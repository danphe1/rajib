import {Img} from './Img';
type Props = { src: string; alt: string };
/** Finished illustrations retain their original brushwork and blue palette. */
export function AgendaArtwork({ src, alt }: Props) {
 return <div className="agenda-artwork"><Img src={src} alt={alt} sizes="160px"/></div>;
}
