/**
 * The logo (assets/logo.svg), drawn with DOM calls rather than an <img> or innerHTML:
 * some sites' security policies block data: images and HTML strings, but not this.
 * scripts/build.mjs reads the SVG file and passes it in as __LOGO__.
 */
export type LogoNode = [tag: string, attrs: Record<string, string>, children: LogoNode[]];
declare const __LOGO__: LogoNode;

const SVG_NS = 'http://www.w3.org/2000/svg';

export function logoElement(size: number): SVGSVGElement {
  // Gradient ids must be unique on the page; the panel shows only one logo.
  const build = ([tag, attrs, kids]: LogoNode): Element => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (k !== 'xmlns') el.setAttribute(k, v);
    kids.forEach((k) => el.append(build(k)));
    return el;
  };
  const svg = build(__LOGO__) as SVGSVGElement;
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}
