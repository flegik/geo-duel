/** Reproduce the additive SQL seed from the exact frontend question generator. */
import {appendFileSync} from 'node:fs';
import {additionalFlagQuestions} from '../src/flags';
import {flagImagePath} from '../src/territoryFlags';

const output=process.argv[2];
if(!output)throw Error('Pass SQL migration output path');
if(additionalFlagQuestions.length!==780)throw Error('Expected four new variants for each of 195 countries');
const questions=additionalFlagQuestions.map(q=>{
 const optionImages=q.media?.type==='flag-options'?q.options.map(name=>flagImagePath(name)):undefined;
 if(optionImages?.some(path=>!path))throw Error('Missing option SVG for '+q.id);
 return {...q,provenance:{...q.provenance,...(optionImages?{optionImages}:{})}};
});
appendFileSync(output,`
insert into game.questions(id,category,difficulty,prompt,options,correct,explanation,media,provenance,enabled)
select id,category,difficulty,prompt,options,correct,explanation,media,provenance,true
from jsonb_to_recordset($classic_flags$${JSON.stringify(questions)}$classic_flags$::jsonb)
as q(id text,category text,difficulty integer,prompt text,options jsonb,correct integer,explanation text,media jsonb,provenance jsonb)
on conflict(id) do nothing;
`);
