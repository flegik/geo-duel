/** Render the actual flag vectors with libvips/librsvg. No network or generated flag images. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {colorFlags} from '../src/colorFlagGame';
import {replaceFlagPaint} from '../src/colorFlagSvg';
import type {HexColor} from '../src/colorScoring';

const {default:sharp}=await import(process.env.GEODUEL_SHARP_MODULE??'sharp');
const render=(svg:string)=>sharp(Buffer.from(svg),{density:32,limitInputPixels:80_000_000})
  .resize({width:320,height:320,fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});

let smallest={id:'',coverage:1};
for(const flag of colorFlags){
 const svg=readFileSync('public'+flag.asset,'utf8');
 const original=await render(svg);
 const restored=await render(replaceFlagPaint(svg,flag,flag.reference));
 assert.deepEqual(restored.info,original.info,flag.id+' proportions');
 assert(restored.data.equals(original.data),flag.id+' restored artwork differs');

 // A black/white render pair identifies the region influenced by the target
 // paint, including partial pixels along antialiased vector edges.
 const dark=(await render(replaceFlagPaint(svg,flag,'#000000'))).data;
 const light=(await render(replaceFlagPaint(svg,flag,'#FFFFFF'))).data;
 const start=flag.starts[0];
 const edit:HexColor=start==='#13A6FA'?'#EA3778':'#13A6FA';
 const variants=await Promise.all([start,edit].map(async hex=>(await render(replaceFlagPaint(svg,flag,hex))).data));
 let colored=0,area=0,full=0;
 for(let p=0;p<original.data.length;p+=4){
  const originalAlpha=original.data[p+3];
  assert.equal(dark[p+3],originalAlpha,flag.id+' dark alpha');
  assert.equal(light[p+3],originalAlpha,flag.id+' light alpha');
  if(originalAlpha>245) area++;
  const influence=light[p]-dark[p];
  if(originalAlpha>245&&influence>250) full++;
  if(variants[0][p]!==variants[1][p] || variants[0][p+1]!==variants[1][p+1] || variants[0][p+2]!==variants[1][p+2]) colored++;
  for(const variant of variants){
   assert.equal(variant[p+3],originalAlpha,flag.id+' silhouette changed');
   if(dark[p]===light[p]&&dark[p+1]===light[p+1]&&dark[p+2]===light[p+2]){
    assert(Math.abs(variant[p]-original.data[p])<=1&&Math.abs(variant[p+1]-original.data[p+1])<=1
    &&Math.abs(variant[p+2]-original.data[p+2])<=1,flag.id+' changed a pixel outside paint influence');
   }
  }
 }
 const coverage=full/area;
 assert(coverage>=0.08 && colored >= full, flag.id+' mapped area too small: '+coverage);
 if(coverage<smallest.coverage)smallest={id:flag.id,coverage};
}
console.log('PASS: 195/195 original dimensions and identical restored rasters, fixed alpha silhouettes, visible start and edited paint, unaffected regions preserved.');
console.log('Smallest solid mapped area: '+smallest.id+' '+(smallest.coverage*100).toFixed(1)+'%');
