-- GeoDuel: dedicated opt-in 41 territory flags while preserving historic match-question rows.
-- Apply before classic_flags_variants. Do not alter finished match or answer records.
do $precheck$
begin
 if (select count(*) from game.questions where enabled and category='flags'
     and id ~ '^flag-territory-v1-.*-(identify|reverse)$') <> 82 then
  raise exception 'Expected 82 active legacy territory recognition questions';
 end if;
end
$precheck$;

alter table game.questions drop constraint questions_category_check;
alter table game.questions add constraint questions_category_check
 check (category in ('flags','territories','maps','capitals','silhouettes','borders','landmarks','world','germany'));

alter table game.participants drop constraint participants_question_format_check;
alter table game.participants add constraint participants_question_format_check
 check (question_format in (1,2,3,4,5,6));

-- Clone before disabling: previous duel reviews keep the original question IDs,
-- category, score, rendered options, and full recorded question history.
insert into game.questions(id,category,difficulty,prompt,options,correct,explanation,media,provenance,enabled)
select regexp_replace(id,'^flag-territory-v1-','flag-territory-v2-'),'territories',
 difficulty,prompt,options,correct,explanation,media,provenance,true
from game.questions
where category='flags' and enabled and id ~ '^flag-territory-v1-.*-(identify|reverse)$'
on conflict(id) do nothing;

update game.questions set enabled=false
where category='flags' and enabled and id ~ '^flag-territory-v1-.*-(identify|reverse)$';

do $category_check$
begin
 if (select count(*) from game.questions where category='territories' and enabled
     and id ~ '^flag-territory-v2-.*-(identify|reverse)$') <> 82 then
  raise exception 'Expected exactly 82 active territory flags';
 end if;
 if exists(select 1 from game.questions where enabled and category='flags'
     and provenance ? 'territoryId') then
  raise exception 'Classic flags must not include additional territory flags';
 end if;
end
$category_check$;

-- Existing category validation is fixed-list; extend it without replacing its logic.
do $counts$
declare def text:=pg_get_functiondef('game.normalize_duel_counts(jsonb)'::regprocedure);
 old_list text:='''flags'',''maps'',''capitals'',''silhouettes'',''borders'',''landmarks'',''world'',''germany''';
begin
 if strpos(def,old_list)=0 then raise exception 'Unexpected normalize_duel_counts definition';end if;
 execute replace(def,old_list,'''flags'',''territories'',''maps'',''capitals'',''silhouettes'',''borders'',''landmarks'',''world'',''germany''');
end
$counts$;

-- Keep native flag selection, multiplayer stats, RLS, and result format intact.
-- Old question-format-5 clients never receive the opt-in new category.
do $rpc$
declare def text:=pg_get_functiondef('public.geoduel(text,jsonb)'::regprocedure);
 list_old text:='''flags'',''maps'',''capitals'',''silhouettes'',''borders'',''landmarks'',''world'',''germany''';
 new_format text:='case payload->>''questionFormat'' when ''5'' then 5';
 before_create text:='if ''germany''=any(cats) and coalesce(payload->>''questionFormat'','''') not in';
 before_join text:='if ''germany''=any(ro.selected_categories) and coalesce(payload->>''questionFormat'','''') not in';
 old_config text:='if ''germany''=any(cats) and exists(select 1 from game.participants p where p.room_id=r and p.question_format<3) then';
 old_start text:='if ro.host<>u then raise exception ''Nur der Host kann das Duell starten.'';end if;';
 old_random text:='and (category<>''germany'' or not exists';
 old_unsupported text:=$legacy$qb.enabled and qb.id ~ '^(flag-image|city-map|landmark-city|world-compare)-v1-'$legacy$;
 old_rematch text:='insert into game.participants(room_id,profile_id) select old_r,profile_id from game.participants where room_id=r;';
begin
 if strpos(def,list_old)=0 or strpos(def,new_format)=0
  or strpos(def,before_create)=0 or strpos(def,before_join)=0
  or strpos(def,old_config)=0 or strpos(def,old_start)=0
  or strpos(def,old_random)=0 or strpos(def,old_rematch)=0 or strpos(def,old_unsupported)=0 then
  raise exception 'Unexpected GeoDuel RPC contract: review current definition before migration';
 end if;
 def:=replace(def,list_old,'''flags'',''territories'',''maps'',''capitals'',''silhouettes'',''borders'',''landmarks'',''world'',''germany''');
 def:=replace(def,new_format,'case payload->>''questionFormat'' when ''6'' then 6 when ''5'' then 5');
 def:=replace(def,'not in (''3'',''4'',''5'')','not in (''3'',''4'',''5'',''6'')');
 def:=replace(def,before_create,
  'if ''territories''=any(cats) and coalesce(payload->>''questionFormat'','''')<>''6'' then raise exception ''Bitte GeoDuel für Gebietsflaggen aktualisieren.'';end if;'||chr(10)||'   '||before_create);
 def:=replace(def,before_join,
  'if ''territories''=any(ro.selected_categories) and coalesce(payload->>''questionFormat'','''')<>''6'' then raise exception ''Bitte GeoDuel aktualisieren, um Gebietsflaggen zu spielen.'';end if;'||chr(10)||'   '||before_join);
 def:=replace(def,old_config,
  'if ''territories''=any(cats) and exists(select 1 from game.participants p where p.room_id=r and p.question_format<6) then'||chr(10)||
  '   raise exception ''Für Gebietsflaggen benötigen beide die neue GeoDuel-Version.''; end if;'||chr(10)||'  '||old_config);
 def:=replace(def,old_start,
  old_start||chr(10)||'  if ''territories''=any(ro.selected_categories) and exists(select 1 from game.participants p where p.room_id=r and p.question_format<6) then raise exception ''Bitte beide GeoDuel aktualisieren.'';end if;');
 -- Format 1 never supported image answers; new reverse IDs must not bypass that restriction.
 def:=replace(def,old_unsupported,$legacy$qb.enabled and (qb.media->>'type'='flag-options' or qb.id ~ '^(flag-image|city-map|landmark-city|world-compare)-v1-')$legacy$);
 def:=replace(def,old_random,'and category<>''territories'' '||old_random);
 def:=replace(def,old_rematch,
  'insert into game.participants(room_id,profile_id,question_format) select old_r,profile_id,question_format from game.participants where room_id=r;');
 execute def;
end
$rpc$;

-- True only for NEW opt-in territory questions; old disabled IDs remain for history.
do $final_check$
begin
 if exists(select 1 from game.questions where enabled and category='flags' and provenance ? 'territoryId') then
  raise exception 'Territories leaked into classic flags';
 end if;
end
$final_check$;
