import type {HexColor} from './colorScoring';

export const editableFlagPaint = 'var(--flag-paint)';
export type FlagPaint = {paints: string[]; defaultFill?: boolean};

// Restrict matching to SVG paint properties. Stroke widths, hex-looking IDs,
// references, paths, and declarations for other colors pass through unchanged.
const paint = 'fill|stroke|color|stop-color';
const attribute = new RegExp(String.raw`(\s(?:${paint})\s*=\s*)(["'])([^"'<>]*)\2`, 'gi');
const declaration = new RegExp(String.raw`(^|[;{])(\s*(?:${paint})\s*:\s*)([^;}"']+)`, 'gi');

export function replaceFlagPaint(source: string, target: FlagPaint, replacement: HexColor | typeof editableFlagPaint) {
  const values = new Set(target.paints);
  let changes = 0;
  const replace = (value: string) => {
    const token = value.trim().replace(/\s*!important$/i, '');
    if (!values.has(token)) return value;
    changes++;
    return value.replace(token, replacement);
  };
  const replaceDeclarations = (css: string) =>
    css.replace(declaration, (_match, prefix, property, value) => prefix + property + replace(value));
  let svg = source.replace(attribute, (_match, prefix, quote, value) => prefix + quote + replace(value) + quote)
    .replace(/(\sstyle\s*=\s*)(["'])([^"']*)\2/gi,
      (_match, prefix, quote, css) => prefix + quote + replaceDeclarations(css) + quote)
    .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
      (_match, open, css, close) => open + replaceDeclarations(css) + close);

  if (target.defaultFill) {
    svg = svg.replace(/<svg\b([^>]*)>/i, (_match, attributes: string) => {
      if (/\sfill\s*=/i.test(attributes)) throw Error('SVG has an explicit root fill');
      changes++;
      return '<svg' + attributes + ' fill="' + replacement + '">';
    });
  }
  if (!changes) throw Error('The configured flag paint was not found');
  return svg;
}
