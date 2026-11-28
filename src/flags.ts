import {expandedSubjects} from './questionPool';
import registry from '../data/flags/registry.json';
import families from '../data/flags/groups.json';
import {territoryFlagQuestions,retiredTerritoryQuestions} from './territoryFlags';
import type {Question} from './engine';
export type FlagEntry=typeof registry[number];
export const flags=registry;
export const flagGroups=families;
const byCode=new Map(flags.map(f=>[f.iso,f]));
function hash(text:string){let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function shuffled<T>(input:T[],seed:string){const a=[...input];let n=hash(seed);for(let i=a.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function flagSimilarity(a:FlagEntry,b:FlagEntry){
 if(a.iso===b.iso||a.excluded.includes(b.iso)||b.excluded.includes(a.iso))return -1;
 const shared=a.groups.filter(g=>b.groups.includes(g));
 // Rare, specific families outweigh broad regional families.
 return shared.reduce((sum,id)=>sum+30/(families.find(g=>g.id===id)!.members.length),0)+(a.similar.includes(b.iso)?10-a.similar.indexOf(b.iso):0);
}
export function flagAlternatives(flag:FlagEntry,challenge:1|2|3):FlagEntry[]{
 const ranked=flags.filter(f=>flagSimilarity(flag,f)>0).sort((a,b)=>flagSimilarity(flag,b)-flagSimilarity(flag,a)||a.iso.localeCompare(b.iso));
 if(ranked.length<3)throw Error(`Missing plausible alternatives: ${flag.iso}`);
 const indices=challenge===3?[0,1,2]:challenge===2?[0,1,3]:[0,3,5];
 const selected:FlagEntry[]=[];
 for(const index of indices){const candidate=ranked[Math.min(index,ranked.length-1)];if(!selected.includes(candidate))selected.push(candidate);}
 for(const f of ranked)if(selected.length<3&&!selected.includes(f))selected.push(f);
 return selected;
}
export function generateFlagQuestions():Question[]{
 return flags.flatMap(flag=>([1,2,3] as const).map(challenge=>{
 const options=shuffled([flag,...flagAlternatives(flag,challenge)],`${flag.iso}:${challenge}`).map(f=>f.name);
 const difficulty=Math.max(flag.familiarity,challenge);
 const groups=flag.groups.map(id=>families.find(g=>g.id===id)!.description);
 return {id:flag.questionIds[challenge-1],category:'flags',difficulty,prompt:'Zu welchem Land gehört diese Flagge?',options,correct:options.indexOf(flag.name),enabled:true,
 explanation:`Die Flagge gehört zu ${flag.name}. Erkennungsmerkmale: ${groups.slice(0,2).join('; ')}. Vergleiche die Reihenfolge der Farben, die Position der Symbole und die Proportionen.`,
 media:{type:'image',src:flag.svg,alt:'Abgebildete Staatsflagge in Originalproportionen',license:'Public Domain – Flagpedia / Wikimedia Commons'},
 provenance:{sources:[flag.source,'https://flagpedia.net/download'],subjectKey:`flag:${flag.iso}`,iso:flag.iso,challenge,confusions:flagAlternatives(flag,challenge).map(f=>f.iso)}
 } as Question;
 }));
}
export const flagQuestions=generateFlagQuestions();

/**
 * Extra fixed, reproducible distractor combinations for the ORIGINAL 195 flags.
 * Keep all original IDs and four existing questions per country unchanged.
 * New IDs are additive so existing results, history and question links survive.
 */
function alternativeVariant(flag:FlagEntry,challenge:1|2|3,variant:number):FlagEntry[]{
 const ranked=flags.filter(f=>flagSimilarity(flag,f)>0)
  .sort((a,b)=>flagSimilarity(flag,b)-flagSimilarity(flag,a)||a.iso.localeCompare(b.iso));
 if(ranked.length<3)throw Error(`Missing alternatives: ${flag.iso}`);
 // Preserve at least one very close visual match; vary the other two within the strongest families.
 const cap=Math.min(ranked.length,challenge===3?6:8);
 const first=ranked[(variant+challenge)%Math.min(3,ranked.length)];
 return [first,...shuffled(ranked.slice(0,cap).filter(f=>f.iso!==first.iso),`classic-extra:${flag.iso}:${challenge}:${variant}`).slice(0,2)];
}
export const additionalFlagQuestions:Question[]=flags.flatMap(flag=>([1,2] as const).flatMap(variant=>{
 const challenge=(variant===1?2:3) as 1|2|3;
 const others=alternativeVariant(flag,challenge,variant);
 const options=shuffled([flag,...others],`classic-extra:${flag.iso}:${variant}:forward`).map(f=>f.name);
 const reverseChallenge=(variant===1?1:3) as 1|2|3;
 const reverseOthers=alternativeVariant(flag,reverseChallenge,variant+2);
 const reverseOptions=shuffled([flag,...reverseOthers],`classic-extra:${flag.iso}:${variant}:reverse`).map(f=>f.name);
 const base={enabled:true,category:'flags' as const};
 return [
  {...base,id:`flag-classic-extra-v1-${flag.iso.toLowerCase()}-identify-${variant}`,
   difficulty:Math.max(flag.familiarity,challenge),prompt:'Zu welchem Land gehört diese Flagge?',
   options,correct:options.indexOf(flag.name),
   explanation:`Die Flagge gehört zu ${flag.name}. Achte auf Farben, Symbole und ihre Reihenfolge.`,
   media:{type:'image',src:flag.svg,alt:'Staatsflagge in Originalproportionen',license:'Public Domain – Flagpedia / Wikimedia Commons'},
   provenance:{sources:[flag.source,'https://flagpedia.net/download'],subjectKey:`flag:${flag.iso}`,iso:flag.iso,challenge,confusions:others.map(f=>f.iso)}},
  {...base,id:`flag-classic-extra-v1-${flag.iso.toLowerCase()}-reverse-${variant}`,
   difficulty:Math.max(flag.familiarity,reverseChallenge),prompt:`Welche dieser vier Flaggen gehört zu ${flag.name}?`,
   options:reverseOptions,correct:reverseOptions.indexOf(flag.name),
   explanation:`Die richtige Flagge gehört zu ${flag.name}. Vergleiche sie mit den ähnlichen Alternativen.`,
   media:{type:'flag-options',src:'choice:flags',alt:'Vier Staatsflaggen zur Auswahl',license:'Public Domain – Flagpedia / Wikimedia Commons'},
   provenance:{sources:[flag.source,'https://flagpedia.net/download'],subjectKey:`flag:${flag.iso}`,iso:flag.iso,challenge:reverseChallenge,confusions:reverseOthers.map(f=>f.iso)}},
 ] as Question[];
}));

export const reverseFlagQuestions:Question[]=flags.map(flag=>{
 const challenge=(1+hash(`reverse:${flag.iso}`)%3) as 1|2|3;
 const alternatives=flagAlternatives(flag,challenge);
 const options=shuffled([flag,...alternatives],`reverse:${flag.iso}:options`).map(country=>country.name);
 return {
  id:`flag-image-v1-${flag.questionIds[0].split('-').at(-1)}`,
  category:'flags',difficulty:Math.max(flag.familiarity,challenge),
  prompt:`Welche dieser vier Flaggen gehört zu diesem Land? ${flag.name}`,
  options,correct:options.indexOf(flag.name),enabled:true,
  explanation:`Diese Flagge gehört zu ${flag.name}. Vergleiche Farben, Symbole und deren Anordnung mit den anderen Flaggen.`,
  media:{type:'flag-options',src:'choice:flags',alt:'Vier Staatsflaggen als Antwortmöglichkeiten',license:'Public Domain – Flagpedia / Wikimedia Commons'},
  provenance:{sources:[flag.source,'https://flagpedia.net/download'],subjectKey:`flag:${flag.iso}`,iso:flag.iso,challenge,confusions:alternatives.map(country=>country.iso)},
 };
});
const subjects=new Map([...flagQuestions,...reverseFlagQuestions,...additionalFlagQuestions,...territoryFlagQuestions,...retiredTerritoryQuestions].map(q=>[q.id,q.provenance.subjectKey!]));
export function questionSubject(question:Pick<Question,'id'|'category'|'options'|'correct'|'provenance'>){
 if(question.category!=='flags'&&question.category!=='territories')return question.provenance?.subjectKey??question.id;
 return question.provenance?.subjectKey??subjects.get(question.id)??`flag:${flags.find(f=>f.name===question.options[question.correct])?.iso??question.id}`;
}
export function seenSubject(id:string){return subjects.get(id)??expandedSubjects.get(id)??legacySubjects.get(id)??id;}
// Preserves the effect of old history without rewriting stored user data.
const legacyCodes='DE FR IT ES GB US CA BR JP AU SE NO FI PL GR PT CH AT TR MX AR CL PE CO MA EG KE TH VN NZ'.split(' ');
const legacySubjects=new Map(legacyCodes.map((iso,i)=>[`flags-${String(i+1).padStart(3,'0')}`,`flag:${iso}`]));
