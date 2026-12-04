// Local PGlite only. An optional private snapshot rehearses live function text.
import {readFileSync} from 'node:fs';
import {questions} from '../src/engine';
import {flagImagePath} from '../src/territoryFlags';
import {createDuelTestDb, migration} from './duel-sql-fixture';

export const colorMigration = readFileSync('supabase/migrations/20261204150000_color_the_flag.sql','utf8');
export async function createColorDuelTestDb(apply = true) {
  const db = await createDuelTestDb();
  for (const name of ['expanded_quiz_activate','flexible_duel_counts','germany_support','germany_seed','germany_activate',
    'city_map_answer_formats','quiz_quality','retire_specialist_city_maps','territory_flags','territory_world_topic']) {
    await db.exec(migration('_'+name));
  }
  const base = questions.filter(q => !q.id.startsWith('flag-territory-v2-') && !q.id.startsWith('flag-classic-extra-v1-'))
    .map(q => ({...q, enabled: /^flag-territory-v1-.*-(identify|reverse)$/.test(q.id) || q.enabled,
      provenance: {...q.provenance, ...(q.media?.type==='flag-options' ? {optionImages:q.options.map(flagImagePath)} : {})}}));
  await db.query("insert into game.questions(id,category,difficulty,prompt,options,correct,explanation,media,provenance,enabled) "+
    "select id,category,difficulty,prompt,options,correct,explanation,media,provenance,enabled "+
    "from jsonb_to_recordset($1::jsonb) as q(id text,category text,difficulty int,prompt text,options jsonb,correct int,"+
    "explanation text,media jsonb,provenance jsonb,enabled bool) on conflict(id) do nothing", [JSON.stringify(base)]);
  for (const name of ['split_classic_territory_flags','classic_flag_variants']) await db.exec(migration('_'+name));
  const baseline = process.env.GEODUEL_FUNCTION_FIXTURE;
  if (baseline) {
    for (const fn of JSON.parse(readFileSync(baseline,'utf8')).functions) await db.exec(fn.definition);
  } else {
    // All preceding migrations rely on this pre-existing production stats function.
    await db.exec("create function game.stats(u uuid) returns jsonb language sql stable set search_path='' as "+
      "$$select jsonb_build_object('played',count(*),'history',coalesce(jsonb_agg(game.result(r.id)),'[]')) "+
      "from game.rooms r join game.participants p on p.room_id=r.id where p.profile_id=u and r.status='completed'$$");
  }
  if (apply) await db.exec(colorMigration);
  return db;
}

export async function localDuelRequest(db: Awaited<ReturnType<typeof createColorDuelTestDb>>, user: string,
  action: string, payload: Record<string,unknown>, {gateway = true} = {}) {
  // A transaction binds both faux JWT/Gateway settings to just this request.
  return db.transaction(async tx => {
    await tx.query("select set_config('geo.test_user',$1,true),set_config('game.gateway_verified',$2,true)", [user,String(gateway)]);
    return (await tx.query('select public.geoduel($1,$2::jsonb) as data',[action,JSON.stringify(payload)])).rows[0].data;
  });
}
