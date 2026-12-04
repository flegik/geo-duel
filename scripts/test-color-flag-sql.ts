import assert from 'node:assert/strict';
import {colorFlags} from '../src/colorFlagGame';
import {colorScore} from '../src/colorScoring';
import {colorMigration,createColorDuelTestDb,localDuelRequest} from './color-flag-sql-fixture';

const db = await createColorDuelTestDb(false);
const query = async (sql:string,params:unknown[]=[]) => (await db.query(sql,params)).rows;
const host = '10000000-0000-0000-0000-000000000001';
const guest = '10000000-0000-0000-0000-000000000002';
const outsider = '10000000-0000-0000-0000-000000000003';
const request = (player:string,action:string,payload:Record<string,unknown>={},gateway=true) =>
  localDuelRequest(db,player,action,{questionFormat:6,colorFlagVersion:1,...payload},{gateway});
const play = async (player:string,action:string,payload:Record<string,unknown>={}) => {
  const result=await request(player,action,payload);
  assert(!result?.error,action+': '+result?.error);
  return result;
};
const ready = async (id:string) => {
  for(const player of [host,guest]) await play(player,'ready',{roomId:id,ready:true,configRevision:0});
};
const start = async (id:string) => {
  await ready(id);
  assert.match((await request(guest,'start',{roomId:id})).error,/Host/);
  return play(host,'start',{roomId:id});
};
for(const [player,nickname] of [[host,'Host'],[guest,'Guest'],[outsider,'Outsider']]) await play(player,'profile',{nickname});

async function completeClassic() {
  const room=await play(host,'create',{questionCounts:{flags:4,territories:4}});
  await play(guest,'join',{code:room.code,colorFlagVersion:null});
  const started=await start(room.id);
  assert.equal(started.colorFlag,undefined);
  assert.equal(started.total,8);
  for(let i=0;i<8;i++) for(const player of [host,guest]){
    await play(player,'answer',{roomId:room.id,position:i,option:0});
    await play(player,'next',{roomId:room.id,position:i});
  }
  const review=await play(host,'review',{roomId:room.id});
  assert.equal(review.length,8);
  assert.equal(review.filter((q:any)=>q.category==='territories').length,4);
  return {id:room.id,review,result:(await play(host,'snapshot',{roomId:room.id})).result, stats:await play(host,'stats')};
}

const historic=await completeClassic();
const baseline=await query("select id,status,finished_at from game.rooms order by id");
const permissionSql="select proname,prosecdef,proowner,proacl,proconfig from pg_proc where oid in "+
  "('public.geoduel(text,jsonb)'::regprocedure,'game.snapshot(uuid,uuid)'::regprocedure,'game.stats(uuid)'::regprocedure) order by proname";
const permissions=await query(permissionSql);
await db.exec(colorMigration.replace(/\bcommit;\s*$/i,'rollback;'));
assert.deepEqual(await query("select to_regclass('game.color_flag_catalog')::text as table"),[{table:null}]);
await db.exec(colorMigration);
assert.deepEqual(await query(permissionSql),permissions);
assert.deepEqual(await query("select id,status,finished_at from game.rooms order by id"),baseline);
assert.deepEqual((await play(host,'snapshot',{roomId:historic.id})).result,historic.result);
assert.deepEqual(await play(host,'review',{roomId:historic.id}),historic.review);
assert.deepEqual(await play(host,'stats'),historic.stats);
assert.deepEqual(await query("select id,region,reference,starts from game.color_flag_catalog order by id"),
  colorFlags.map(({id,region,reference,starts})=>({id,region,reference,starts})).sort((a,b)=>a.id.localeCompare(b.id)));
assert.deepEqual(await query("select has_table_privilege('authenticated','game.color_flag_answers','select') as exposed"),[{exposed:false}]);
const expected=await query("select id, reference, guess, game.color_flag_score(guess,reference)::float8 as score "+
  "from game.color_flag_catalog cross join lateral unnest(starts||array[reference,'#000000','#FFFFFF','#112B53','#D43159']) as guess");
for(const {guess,reference,score} of expected) assert.equal(score,colorScore(guess,reference),guess+' '+reference);
console.log('PASS: rollback, migration, unchanged permissions/history, exact 195-state catalogue and '+expected.length+' SQL/TypeScript score pairs.');

const config={mode:'color-flag',flagCount:5};
assert.match((await request(host,'create',config,false)).error,/Raumzugang/);
for(const count of [4,21,5.5,'5',null]) assert.match((await request(host,'create',{...config,flagCount:count})).error,/5 und 20/);
const room=await play(host,'create',config);
const roomId=room.id;
assert.deepEqual(room.colorFlag,{count:5});
assert.equal((await play(host,'create',config)).id,roomId);
assert.equal((await play(host,'active',{colorFlagVersion:null})),null);
assert.match((await request(guest,'join',{code:room.code,colorFlagVersion:null})).error,/aktualisiere/);
assert.match((await request(outsider,'snapshot',{roomId})).error,/gehörst/);
await play(guest,'join',{code:room.code});
assert.match((await request(outsider,'join',{code:room.code})).error,/voll/);
assert.match((await request(host,'start',{roomId})).error,/bereit/);
await start(roomId);

async function finishColor(id:string, count:number, same=false){
  const first=await play(host,'snapshot',{roomId:id});
  const sequence:string[]=[];
  for(let i=0;i<count;i++){
    const hp=await play(host,'snapshot',{roomId:id}),gp=await play(guest,'snapshot',{roomId:id});
    assert.deepEqual(hp.colorFlag.puzzle,gp.colorFlag.puzzle);
    const puzzle=hp.colorFlag.puzzle;
    const target=colorFlags.find(f=>f.id===puzzle.id)!;
    assert(target && target.starts.includes(puzzle.start));
    assert(!hp.colorFlag.feedback && !gp.colorFlag.feedback && !hp.colorFlag.result);
    assert.deepEqual(Object.keys(puzzle).sort(),['id','start']);
    sequence.push(puzzle.id);
    assert.match((await request(host,'next',{roomId:id,position:i})).error,/bestätige/);
    if(i===0){
      assert.match((await request(host,'answer',{roomId:id,position:i+1,hex:'#123456'})).error,/aktuelle Flagge/);
      assert.match((await request(host,'answer',{roomId:id,position:i,hex:'#123'})).error,/Ungültige Farbe/);
    }
    const a=await play(host,'answer',{roomId:id,position:i,hex:target.reference.toLowerCase()});
    const feedback={guess:target.reference,reference:target.reference,points:20};
    assert.deepEqual(a.colorFlag.feedback,feedback);
    assert.deepEqual((await play(host,'answer',{roomId:id,position:i,hex:'#123456'})).colorFlag.feedback,feedback);
    const unscored=await play(guest,'active');
    assert.equal(unscored.colorFlag.feedback,undefined);
    assert.equal(unscored.colorFlag.result,undefined);
    assert(unscored.players.every((p:any)=>p.points===undefined&&p.guess===undefined));
    assert.equal(unscored.players.find((p:any)=>p.id===host).progress,i+1);
    const moved=await play(host,'next',{roomId:id,position:i});
    assert.equal((await play(host,'next',{roomId:id,position:i})).cursor,i+1);
    if(i+1===count) {
      assert(moved.finished && moved.status==='playing');
      assert(!((await play(host,'active')).colorFlag.result));
    }
    await play(guest,'answer',{roomId:id,position:i,hex:same?target.reference:puzzle.start});
    await play(guest,'next',{roomId:id,position:i});
  }
  assert.equal(new Set(sequence).size,count);
  const a=await play(host,'snapshot',{roomId:id}),b=await play(guest,'snapshot',{roomId:id});
  assert.equal(a.status,'completed');
  assert.deepEqual(a.colorFlag.result,b.colorFlag.result);
  const {players,turns}=a.colorFlag.result;
  assert.equal(players[0].total,100);assert.equal(players[0].average,20);
  assert(same?players[1].total===100:players[1].total<100);
  assert(turns.every((t:any)=>t.answers.length===2));
  assert.deepEqual(turns.map((t:any)=>t.id),sequence);
  return sequence;
}
const flags=await finishColor(roomId,5);
const rematch=await play(guest,'rematch',{roomId});
assert.equal((await play(host,'rematch',{roomId})).id,rematch.id);
assert.deepEqual(rematch.colorFlag,{count:5});
assert.equal((await play(host,'snapshot',{roomId})).rematchId,rematch.id);
await start(rematch.id);
assert(!(await finishColor(rematch.id,5,true)).some(id=>flags.includes(id)));
assert.deepEqual(await play(host,'stats'),historic.stats);
console.log('PASS: shared code/flag/start, membership, legacy clients, invalid input, retries, snapshots, wait/privacy, scores, rematch, draw.');

const maximum=await play(host,'create',{...config,flagCount:20});
assert.equal(maximum.total,20);
await play(guest,'join',{code:maximum.code});
await start(maximum.id);
await finishColor(maximum.id,20);
const classic=await completeClassic();
assert.equal(classic.stats.played,2);
console.log('PASS: full 20-flag duel and classic/territory regression.');
await db.close();
