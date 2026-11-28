import {test} from 'node:test';
import assert from 'node:assert/strict';
import {categories,createRound,emptyState,questions} from '../src/engine';
import {additionalFlagQuestions,flags,flagQuestions,reverseFlagQuestions,questionSubject,seenSubject,flagSimilarity} from '../src/flags';
import {territoryFlagQuestions,retiredTerritoryQuestions} from '../src/territoryFlags';
import {randomDuelCategories} from '../src/duelConfiguration';

test('Original 195 flags stay exactly as before; 780 extra variants add different answer sets',()=>{
 assert.equal(flags.length,195);
 assert.equal(flagQuestions.length,585);
 assert.equal(reverseFlagQuestions.length,195);
 assert.equal(additionalFlagQuestions.length,780);
 const ids=new Set([...flagQuestions,...reverseFlagQuestions,...additionalFlagQuestions].map(q=>q.id));
 assert.equal(ids.size,1560);
 let variedCountries=0;
 for(const f of flags){
  const original=[...flagQuestions,...reverseFlagQuestions].filter(q=>q.provenance.iso===f.iso);
  const additions=additionalFlagQuestions.filter(q=>q.provenance.iso===f.iso);
  assert.equal(original.length,4);
  assert.equal(additions.length,4);
  assert.ok(additions.every(q=>q.category==='flags'&&q.options[q.correct]===f.name));
  if(new Set([...original,...additions].map(q=>q.options.filter((_,i)=>i!==q.correct).sort().join('|'))).size>=2)variedCountries++;
  for(const q of additions){
   assert.equal(new Set(q.options).size,4);
   assert.equal(q.options.length,4);
   assert.equal(questionSubject(q),`flag:${f.iso}`);
   assert.equal(seenSubject(q.id),questionSubject(q));
   for(const name of q.options.filter((_,i)=>i!==q.correct)){
    const other=flags.find(flag=>flag.name===name);
    assert.ok(other, 'Unknown option '+name);
    assert.ok(flagSimilarity(f,other!)>0,`Unrelated flag: ${f.iso}/${name}`);
   }
  }
 }
 assert.ok(variedCountries>=150, 'Most flags should have multiple distractor combinations');
});

test('Specialist territory flags are opt-in, and old question IDs remain disabled',()=>{
 assert.equal(categories.territories.name,'Gebietsflaggen');
 assert.equal(territoryFlagQuestions.length,82);
 assert.equal(questions.filter(q=>q.category==='territories'&&q.enabled).length,82);
 assert.equal(questions.filter(q=>q.category==='flags'&&q.enabled).length,1560);
 assert.equal(new Set(territoryFlagQuestions.map(questionSubject)).size,41);
 assert.equal(retiredTerritoryQuestions.filter(q=>q.id.endsWith('-identify')||q.id.endsWith('-reverse')).length,82);
 for(const q of territoryFlagQuestions){
  const oldId=q.id.replace(/^flag-territory-v2-/,'flag-territory-v1-');
  const old=questions.find(old=>old.id===oldId);
  assert.ok(old&&!old.enabled&&old.category==='flags');
  assert.equal(questionSubject(q),seenSubject(oldId));
 }
 for(let n=0;n<30;n++){
  const random=()=>((n*17+7)%97)/97;
  const round=createRound(emptyState(),12,undefined,random);
  assert.equal(round.questions.some(q=>q.category==='territories'),false);
 }
 const training=createRound(emptyState(),16,'territories');
 assert.equal(training.questions.length,16);
 assert.ok(training.questions.every(q=>q.category==='territories'));
 assert.equal(new Set(training.questions.map(questionSubject)).size,16);
 assert.equal(randomDuelCategories.map(String).includes('territories'),false);
});

test('The prepared SQL seed matches every generated extra question and its option images',async()=>{
 const {readFileSync}=await import('node:fs');
 const {flagImagePath}=await import('../src/territoryFlags');
 const sql=readFileSync('supabase/migrations/20261128170010_classic_flag_variants.sql','utf8');
 const payload=JSON.parse(sql.match(/\$classic_flags\$([\s\S]*?)\$classic_flags\$/)![1]);
 const expected=additionalFlagQuestions.map(q=>({...q,provenance:{...q.provenance,...(q.media?.type==='flag-options'?{optionImages:q.options.map(flagImagePath)}:{})}}));
 assert.deepEqual(payload,expected);
});

test('Existing solo questions, records and legacy territory subject history survive the split',async()=>{
 const {loadState,saveState,answerRound,nextRound,recordRound,soloSummary}=await import('../src/engine');
 const legacy=retiredTerritoryQuestions.find(q=>q.id.endsWith('-identify'))!;
 const embedded={...legacy,enabled:true};
 const record={id:'previous',mode:'training' as const,category:'flags' as const,date:'2026-11-26',points:3,maxPoints:3,correct:1,total:1,categories:{flags:{correct:1,total:1,points:3}}};
 const original={version:1 as const,round:{id:'legacy-active',mode:'training' as const,category:'flags' as const,questions:[embedded],answers:[],cursor:0,status:'playing' as const,createdAt:'2026-11-26'},records:[record],seen:[legacy.id]};
 const data=new Map([['geoduel-solo-v1',JSON.stringify(original)]]),storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
 const restored=loadState(storage);assert.deepEqual(restored,original);saveState(restored,storage);assert.deepEqual(loadState(storage),original);
 const finished=recordRound(restored,nextRound(answerRound(restored.round!,embedded.correct)));
 assert.equal(finished.records.length,2);assert.deepEqual(finished.records[1],record);assert.equal(soloSummary(finished.records).played,2);assert.equal(seenSubject(legacy.id),questionSubject(territoryFlagQuestions.find(q=>q.id===legacy.id.replace('v1-','v2-'))!));
 assert.deepEqual(recordRound(finished,finished.round!),finished,'completed old round is counted once');
});
