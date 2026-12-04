import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import registry from '../data/flags/registry.json';
import territories from '../data/flags/territories.json';
import {colorFeedback, colorFlags, colorSoloKey, colorTotals, drawColorFlags, loadColorSolo, nextColorSolo, submitColorSolo} from '../src/colorFlagGame';
import {editableFlagPaint, replaceFlagPaint} from '../src/colorFlagSvg';
import {colorDistance, colorScore, deltaE2000, hexToHsv, hsvToHex, type HexColor} from '../src/colorScoring';

const fromDisk = (asset: string) => readFileSync(new URL('../public' + asset, import.meta.url), 'utf8');

test('All 195 original state assets have a unique, playable vector paint mapping', () => {
  assert.deepEqual(colorFlags.map(f => f.id).sort(), registry.map(f => f.iso).sort());
  assert.equal(new Set(colorFlags.map(f => f.id)).size, 195);
  const territoryIds = new Set(territories.map(t => t.id.toUpperCase()));
  for (const flag of colorFlags) {
    assert(!territoryIds.has(flag.id), flag.id);
    assert(flag.name.length > 1 && flag.ratio > 0, flag.id);
    const original = fromDisk(flag.asset);
    assert.equal(createHash('sha256').update(original).digest('hex'), flag.sha256, flag.id);
    const root = original.match(/<svg\b[^>]*>/i)?.[0];
    assert(root, flag.id);
    const width = root.match(/\swidth="([\d.eE+-]+)(?:px)?"/)?.[1];
    const height = root.match(/\sheight="([\d.eE+-]+)(?:px)?"/)?.[1];
    const box = root.match(/\sviewBox="([^"]+)"/)?.[1].trim().split(/[ ,]+/).map(Number);
    assert.equal(flag.ratio, width && height ? Number(width) / Number(height) : box![2] / box![3], flag.id);
    const vector = replaceFlagPaint(original, flag, editableFlagPaint);
    assert(vector.includes(editableFlagPaint), flag.id);
    assert.equal(vector.replaceAll(editableFlagPaint, flag.reference), replaceFlagPaint(original, flag, flag.reference), flag.id);
    assert(flag.starts.length >= 2, flag.id);
    for (const start of flag.starts) assert(colorDistance(start, flag.reference) >= 30, flag.id);
    // The accessible range controls use steps of 0.1. Every reference can be hit.
    for (const hex of [...flag.starts, flag.reference]) {
      const {h,s,v} = hexToHsv(hex);
      const step = (x: number) => Math.round(x * 10) / 10;
      assert.equal(hsvToHex({h: step(h), s: step(s), v: step(v)}), hex, flag.id + ' ' + hex);
    }
    assert.equal(colorScore(flag.reference, flag.reference), 20, flag.id);
  }
  const onlyPaint = '<svg id="#fff"><style>.x{fill:#fff;stroke:#000}</style><path style="stroke:#fff;stroke-width:1" fill="#fff" clip-path="url(#fff)"/></svg>';
  assert.equal(replaceFlagPaint(onlyPaint, {paints:['#fff']}, '#123456'),
    '<svg id="#fff"><style>.x{fill:#123456;stroke:#000}</style><path style="stroke:#123456;stroke-width:1" fill="#123456" clip-path="url(#fff)"/></svg>');
});

test('CIEDE2000 agrees with published Lab test cases and scores blues, reds and neutrals', () => {
  for (const [first, second, expected] of [
    [[50,2.6772,-79.7751],[50,0,-82.7485],2.0425],
    [[50,3.1571,-77.2803],[50,0,-82.7485],2.8615],
    [[50,2.5,0],[50,0,-2.5],4.3065],
    [[50,2.49,-0.001],[50,-2.49,0.0011],7.2195],
  ] as const) {
    assert(Math.abs(deltaE2000([...first], [...second]) - expected) < 0.00005);
    assert(Math.abs(deltaE2000([...second], [...first]) - expected) < 0.00005);
  }
  for (const [target, guesses, bands] of [
    ['#002395', ['#00249A','#142E81','#3762B8','#FECB00'], [[18,20],[14,18],[8,14],[0,8]]],
    ['#C8102E', ['#CB102E','#D03931','#DF7558','#009440'], [[18,20],[14,18],[8,14],[0,8]]],
    ['#000000', ['#080808','#202020','#4D4D4D','#FFFFFF'], [[18,20],[14,18],[8,14],[0,8]]],
    ['#FFFFFF', ['#F8F8F8','#DADADA','#A4A4A4','#000000'], [[18,20],[14,18],[8,14],[0,8]]],
  ] as const) {
    const scores = guesses.map(guess => colorScore(guess, target));
    scores.forEach((value,i) => {
      assert(value >= bands[i][0] && value < bands[i][1], target + ' ' + guesses[i] + ' → ' + value);
      assert.equal(value, colorScore(target, guesses[i]));
    });
  }
  assert.equal(hsvToHex({h:200,s:30,v:0}), '#000000');
  assert.equal(hsvToHex({h:200,s:0,v:100}), '#FFFFFF');
  assert.equal(hsvToHex({h:200,s:0,v:50}), '#808080');
  assert.equal(colorScore('#000001', '#000000') < 20, true);
  assert.deepEqual(colorTotals([17,18]), {average:17.5,total:87.5});
});

test('Solo enforces round lengths, diversity, immutable answers and reloadable state', () => {
  const regions = new Map(colorFlags.map(flag => [flag.id, flag.region]));
  for (let count = 5; count <= 20; count++) {
    const puzzles = drawColorFlags(count);
    assert.equal(new Set(puzzles.map(p => p.id)).size, count);
    assert(new Set(puzzles.map(p => regions.get(p.id))).size >= Math.min(5,count));
    assert(!drawColorFlags(count,Math.random,puzzles).some(p => puzzles.some(previous => previous.id === p.id)));
  }
  for (const count of [4,21,5.5]) assert.throws(() => drawColorFlags(count));
  const game = {cursor:0, puzzles:drawColorFlags(5), guesses:[] as HexColor[], draft:'#654321' as const};
  const restore = (value: unknown) => loadColorSolo({getItem:key=>{
    assert.equal(key,colorSoloKey);
    return JSON.stringify(value);
  }});
  assert.deepEqual(restore(game),game);
  assert.equal(restore({...game, cursor:4}),null);
  assert.equal(restore({...game, puzzles:Array(5).fill(game.puzzles[0])}),null);
  assert.equal(nextColorSolo(game),game);
  const answer = submitColorSolo(game,'#123456');
  assert.equal(submitColorSolo(answer,'#654321'),answer);
  assert.equal(restore(answer)?.guesses[0],'#123456');
  assert.equal(colorFeedback(game.puzzles[0],answer.guesses[0]).guess,'#123456');
  assert.equal(nextColorSolo(nextColorSolo(answer)).cursor,1);
});
