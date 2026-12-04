import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {colorFlags} from '../src/colorFlagGame';
import {editableFlagPaint, mountFlagVector, replaceFlagPaint} from '../src/colorFlagSvg';

export const flagViewportCases = ['LT','DJ','KH','PY','LK','WS','US','DM'];
const states = ['reference','start','guess'] as const;

const artwork = colorFlags.map(flag => {
  const svg = readFileSync('public' + flag.asset, 'utf8');
  return {id: flag.id, flag, svg, vector: replaceFlagPaint(svg, flag, editableFlagPaint),
    colors: {reference: flag.reference, start: flag.starts[0], guess: '#13A6FA' as const}};
});

const cases = [
  {name: 'Vergleich', width: 136, height: 80, columns: 5},
  {name: 'Mobilspiel', width: 316, height: 176, columns: 3},
  {name: 'Desktopspiel', width: 410, height: 218, columns: 2},
];

type Frame = {id: string; left: number; top: number; width: number; height: number};
function compareFlag(actual: Buffer, reference: Buffer, stride: number, frame: Frame) {
  let changed = 0;
  const {left, top, width, height} = frame;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = ((top+y)*stride+left+x)*4;
      if (reference[pixel+3] === 0 && actual[pixel+3] === 0) continue;
      if ([0,1,2,3].some(c => Math.abs(reference[pixel+c]-actual[pixel+c]) > 2)) changed++;
    }
  }
  return changed;
}

export async function assertFlagViewports(browser: any, origin: string, label: string) {
  const {default: sharp} = await import(process.env.GEODUEL_SHARP_MODULE ?? 'sharp');
  const page = await browser.newPage({deviceScaleFactor:1});
  const failures = new Map<string,string>();
  let captures = 0;
  try {
    await page.goto(origin + '/_flag-viewports');
    for (const viewport of cases) {
      await page.setViewportSize({width: viewport.width * viewport.columns, height: 800});
      for (const state of states) {
        const flags = artwork.map(({id, flag, svg, vector, colors}) => ({
          id, ratio: flag.ratio, color: colors[state], vector,
          expected: state === 'reference' ? svg : replaceFlagPaint(svg, flag, colors[state]),
        }));
        const frames: Frame[] = await page.evaluate(({flags, viewport, renderer}) => {
          const mount: (host: HTMLElement, svg: string) => void = new Function('return ('+renderer+')')();
          const grid = document.getElementById('viewport-grid')!;
          grid.innerHTML = '';
          grid.dataset.render = 'actual';
          grid.style.cssText = 'display:grid;grid-template-columns:repeat('+viewport.columns+','+
            viewport.width+'px);grid-auto-rows:'+viewport.height+'px;width:max-content';
          return flags.map((flag, i) => {
            const frame = document.createElement('div');
            const inline = document.createElement('div');
            const reference = document.createElement('div');
            const width = Math.floor(Math.min(viewport.width, viewport.height * flag.ratio));
            const height = width / flag.ratio;
            frame.style.cssText = 'position:relative;';
            inline.className = 'actual';
            inline.style.cssText = 'position:absolute;inset:0 auto auto 0;width:'+width+'px;height:'+height+'px;';
            reference.className = 'reference';
            reference.style.cssText = inline.style.cssText;
            inline.style.setProperty('--flag-paint',flag.color);
            // XML rendering is independent of the app's HTML/shadow mount.
            // Set the reference dimensions from the source SVG, then rasterize
            // both in the same compositor to limit differences to edge rounding.
            const original = new DOMParser().parseFromString(flag.expected,'image/svg+xml').documentElement;
            if (original.localName !== 'svg') throw Error('Invalid reference SVG: '+flag.id);
            const svg = document.importNode(original,true) as unknown as SVGSVGElement;
            if (!svg.getAttribute('viewBox')) {
              const nativeWidth = Number(svg.getAttribute('width')?.replace(/px$/,''));
              const nativeHeight = Number(svg.getAttribute('height')?.replace(/px$/,''));
              if (!nativeWidth || !nativeHeight) throw Error('No native dimensions: '+flag.id);
              svg.setAttribute('viewBox','0 0 '+nativeWidth+' '+nativeHeight);
            }
            svg.style.display = 'block';
            svg.style.width = '100%';
            svg.style.height = '100%';
            reference.attachShadow({mode:'open'}).append(svg);
            frame.append(inline,reference);
            grid.append(frame);
            mount(inline,flag.vector);
            const actual = inline.shadowRoot!.querySelector('svg')!.getScreenCTM()!;
            const expected = svg.getScreenCTM()!;
            if (Math.abs(actual.a-expected.a) > 0.000001 || Math.abs(actual.d-expected.d) > 0.000001 ||
                Math.abs(actual.e-expected.e) > 0.001 || Math.abs(actual.f-expected.f) > 0.001) {
              throw Error('Wrong SVG viewport: '+flag.id+' '+viewport.name);
            }
            return {id:flag.id,width,height:Math.ceil(height),left:i%viewport.columns*viewport.width,
              top:Math.floor(i/viewport.columns)*viewport.height};
          });
        }, {flags, viewport, renderer:mountFlagVector.toString()});
        const grid = page.locator('#viewport-grid');
        const options = {omitBackground:true,scale:'css' as const,timeout:45000};
        const actual = await grid.screenshot(options);
        // Capture at identical pixel coordinates to avoid position-dependent antialiasing.
        await grid.evaluate((element: HTMLElement) => {element.dataset.render = 'reference';});
        const reference = await grid.screenshot(options);
        const [a,b] = await Promise.all([actual,reference].map(image =>
          sharp(image).ensureAlpha().raw().toBuffer({resolveWithObject:true})));
        assert.deepEqual(a.info,b.info);
        assert.equal(a.info.width,viewport.width*viewport.columns);
        for (const frame of frames) {
          const changed = compareFlag(a.data,b.data,a.info.width,frame);
          if (changed && !failures.has(frame.id)) {
            failures.set(frame.id,viewport.name+' '+state+' ('+changed+' differing pixels)');
          }
          captures++;
        }
      }
    }
    const ordered = [...failures].sort(([a],[b]) => Number(flagViewportCases.includes(b))-Number(flagViewportCases.includes(a)));
    assert.equal(failures.size,0,label+' mismatch on '+failures.size+' flags: '+JSON.stringify(ordered.slice(0,20)));
    console.log('PASS: '+label+', '+captures+' visual comparisons, 195/195 flags at three sizes and three colors.');
  } finally {await page.close();}
}
