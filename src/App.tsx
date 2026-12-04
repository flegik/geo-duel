import {lazy,Suspense} from 'react';
const WorldAtlas=lazy(()=>import('./WorldAtlas'));
import {QuestionMedia,QuestionImageCredit,type QuestionMediaData,type QuestionResolution} from './QuestionMedia';
import {AnswerOption,answerLetter,hasFlagOptions,hasMapMarkers} from './AnswerOption';
import {cityMapPrompt} from './cityMapOptions';
import {SoloReviewOptions} from './SoloReviewOptions';
import {AnswerDiscovery,useDiscovery} from './AnswerDiscovery';
import {DuelConfiguration} from './DuelLobbyConfiguration';
import './duelConfiguration.css';
import {duelDistribution,duelCategories,validDuelLength,type DuelConfigUpdate} from './duelConfiguration';
import {ColorFlagCount,ColorFlagRound,ColorFlagResults} from './ColorFlagMode';
import {colorFeedback,colorSoloKey,colorTotals,loadColorSolo,newColorSolo,nextColorSolo,submitColorSolo,type ColorSolo} from './colorFlagGame';
import {isHexColor,type HexColor} from './colorScoring';
import {DuelReview} from './DuelReview';
import {PwaUpdate,APP_VERSION} from './PwaUpdate';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {motion,AnimatePresence,useReducedMotion} from 'motion/react';
import {ArrowLeft,ArrowRight,BarChart3,BookOpen,MapPinned,Check,CheckCircle2,ChevronRight,Compass,Copy,Download,Flag,Globe2,Home,Landmark,LoaderCircle,Map,Mountain,Palette,Play,Plus,RotateCcw,Settings2,Share2,Shapes,Signpost,Sparkles,Swords,Target,Trophy,UserRound,Users,WifiOff,X,Building2} from 'lucide-react';
import {questions,answerRound,categories,createRound,loadState,nextRound,recordRound,saveState,soloSummary,type Category,type Question,type Round,type SoloState} from './engine';
import {connectGuest,rpc,supabase,type DuelReviewQuestion,type DuelStats,type Room} from './api';
type View='atlas'|'home'|'solo'|'quiz'|'soloResult'|'colorSolo'|'duel'|'room'|'stats'|'profile';
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
const icons={Flag,Map,Building2,Shapes,Signpost,Landmark,Globe2,MapPinned};
function CategoryIcon({category,size=22}:{category:Category;size?:number}){const Icon=icons[categories[category].icon];return <Icon size={size}/>;}
const pct=(correct:number,total:number)=>total?Math.round(correct/total*100):0;
const date=(value:string)=>new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'short'}).format(new Date(value));
function Button({children,onClick,secondary=false,disabled=false,className='',...attributes}:{children:ReactNode;onClick?:()=>void;secondary?:boolean;disabled?:boolean;className?:string;'aria-expanded'?:boolean}){return <button {...attributes} className={`button ${secondary?'secondary':''} ${className}`} onClick={onClick} disabled={disabled}>{children}</button>;}
function Metric({value,label}:{value:ReactNode;label:string}){return <div className="metric"><strong>{value}</strong><span>{label}</span></div>;}
function Globe(){return <div className="official-globe"><img src="/brand/geoduel-logo.png?v=official1" alt="GeoDuel – offizieller Globus mit Fragezeichen-Kontinent" width="512" height="512"/></div>;}
export default function App(){
 const [preview,setPreview]=useDiscovery();
 const [view,setView]=useState<View>('home');const [solo,setSolo]=useState<SoloState>(loadState);const soloRef=useRef(solo);soloRef.current=solo;
 const [colorSolo,setColorSolo]=useState(()=>loadColorSolo(localStorage));
 const colorSoloRef=useRef(colorSolo);
 const [colorCount,setColorCount]=useState(()=>colorSolo?.puzzles.length??10);
 const [duelMode,setDuelMode]=useState<'quiz'|'color'>('quiz');
 const [duelColorCount,setDuelColorCount]=useState(10);
 const duelDraftRef=useRef<{key:string;hex:HexColor}|null>(null);
 const [count,setCount]=useState<8|12|16>(12);const [nickname,setNickname]=useState(()=>localStorage.getItem('geoduel-nickname')??'');const [nameDraft,setNameDraft]=useState(nickname);
 const [user,setUser]=useState<{id:string;nickname:string}|null>(null);const [room,setRoom]=useState<Room|null>(null);const roomRef=useRef(room);
 type PendingConfig={roomId:string;update:DuelConfigUpdate};
 const [pendingConfig,setPendingConfig]=useState<PendingConfig|null>(null);
 const queuedConfig=useRef<PendingConfig|null>(null);
 const savingConfig=useRef(false);
 const [duelStats,setDuelStats]=useState<DuelStats|null>(null);const [code,setCode]=useState(()=>new URLSearchParams(location.search).get('join')?.replace(/\D/g,'').slice(0,4)??'');
 const [error,setError]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);const busyRef=useRef(false);const [online,setOnline]=useState(navigator.onLine);const [install,setInstall]=useState<InstallEvent|null>(null);
 const [statTab,setStatTab]=useState<'solo'|'duel'>('solo');const [review,setReview]=useState<{roomId:string;questions:DuelReviewQuestion[]}|null>(null);const [confirm,setConfirm]=useState<{text:string;run:()=>void}|null>(null);const reduced=useReducedMotion();const summary=soloSummary(solo.records);
 const persist=useCallback((next:SoloState)=>{try{saveState(next);setSolo(next);soloRef.current=next;return true;}catch{setError('Dein Browser konnte den Fortschritt nicht speichern. Bitte erlaube lokalen Speicher und schaffe freien Speicherplatz.');return false;}},[]);
 const updateRoom=useCallback((value:Room|null)=>{
  const current=roomRef.current;
  if(value&&current?.id===value.id&&value.revision!=null&&current.revision!=null&&value.revision<current.revision)return;
  setRoom(value);roomRef.current=value;if(value)localStorage.setItem('geoduel-last-room',value.id);else localStorage.removeItem('geoduel-last-room');},[]);
 const run=useCallback(async(fn:()=>Promise<void>)=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Ein Fehler ist aufgetreten.');}finally{busyRef.current=false;setBusy(false);}},[]);
 const persistColor=(game:ColorSolo)=>{
  colorSoloRef.current=game;
  setColorSolo(game);
  try{localStorage.setItem(colorSoloKey,JSON.stringify(game));}
  catch{setError('Der Farbfortschritt konnte auf diesem Gerät nicht gespeichert werden.');}
 };
 const navigate=(v:View)=>{setPreview(null);setError('');setReview(null);setView(v);window.scrollTo({top:0});};
 useEffect(()=>{const on=()=>setOnline(navigator.onLine);const prompt=(e:Event)=>{e.preventDefault();setInstall(e as InstallEvent);};window.addEventListener('online',on);window.addEventListener('offline',on);window.addEventListener('beforeinstallprompt',prompt);return()=>{window.removeEventListener('online',on);window.removeEventListener('offline',on);window.removeEventListener('beforeinstallprompt',prompt);};},[]);
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(t);},[notice]);
 useEffect(()=>{let alive=true;if(!supabase||!online)return;void (async()=>{const {data:{session}}=await supabase.auth.getSession();if(!session)return;const profile=await rpc<{id:string;nickname:string}|null>('profile');if(!profile||!alive)return;setUser(profile);setNickname(profile.nickname);setNameDraft(profile.nickname);localStorage.setItem('geoduel-nickname',profile.nickname);const active=await rpc<Room|null>('active');
 if(active&&alive&&!roomRef.current)updateRoom(active);
 else if(alive){
  const lastRoomId=localStorage.getItem('geoduel-last-room');
  const lastRoom=lastRoomId?await rpc<Room>('snapshot',{roomId:lastRoomId}).catch(()=>null):null;
  if(alive&&!roomRef.current&&lastRoom?.status==='completed')updateRoom(lastRoom);
 }
 const stats=await rpc<DuelStats>('stats');if(alive)setDuelStats(stats);})().catch(()=>{});return()=>{alive=false;};},[online,updateRoom]);
 // Realtime carries only an invalidation event, never answers or the rival's score.
 useEffect(()=>{if(!room||!user||!supabase)return;let alive=true;const id=room.id;const refresh=async()=>{
  if(!alive||busyRef.current||document.hidden)return;
  try{
   const next=await rpc<Room>('snapshot',{roomId:id});
   if(!alive||busyRef.current||roomRef.current?.id!==id)return;
   updateRoom(next);
   if(next.status==='completed'){
    if(next.rematchId){
     const rematch=await rpc<Room>('snapshot',{roomId:next.rematchId});
     if(alive&&!busyRef.current&&roomRef.current?.id===id&&(rematch.status==='waiting'||rematch.status==='playing')){
      updateRoom(rematch);
      setReview(null);
     }
    }
    if(alive&&!next.colorFlag)setDuelStats(await rpc<DuelStats>('stats'));
   }
  }catch{if(alive)setNotice('Verbindung unterbrochen. Dein Duell bleibt gespeichert.');}
 };
 const client=supabase;
 let channel:ReturnType<typeof client.channel>|undefined;
 void (async()=>{
  // The RLS-protected event channel needs the guest JWT in its initial join.
  await client.realtime.setAuth();
  if(!alive)return;
  channel=client.channel(`duel-${id}`).on('postgres_changes',{event:'UPDATE',schema:'public',table:'duel_events',filter:`room_id=eq.${id}`},()=>void refresh()).subscribe(status=>{
   if(status==='SUBSCRIBED')void refresh();
  });
 })().catch(()=>{/* Snapshot polling still works while Realtime reconnects. */});
 const timer=setInterval(()=>void refresh(),5000);const visible=()=>void refresh();document.addEventListener('visibilitychange',visible);window.addEventListener('online',visible);return()=>{alive=false;clearInterval(timer);if(channel)void client.removeChannel(channel);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible);};
 },[room?.id,user?.id,updateRoom]);
 const ensureGuest=async()=>{const name=nameDraft.trim()||nickname.trim();if(name.length<2||name.length>24)throw Error('Wähle bitte einen Namen mit 2–24 Zeichen.');const identity=await connectGuest(name);setUser(identity);setNickname(name);localStorage.setItem('geoduel-nickname',name);return identity;};
 const configureDuel=(update:DuelConfigUpdate)=>{
  const current=roomRef.current;
  if(!current||current.status!=='waiting'||busyRef.current)return;
  const request={roomId:current.id,update};
  queuedConfig.current=request;
  setPendingConfig(request);
  if(savingConfig.current)return;
  savingConfig.current=true;
  setError('');
  let expectedRevision=current.configRevision;
  void (async()=>{
   try{
    while(queuedConfig.current){
     const next=queuedConfig.current;
     queuedConfig.current=null;
     const lobby=roomRef.current;
     if(lobby?.id!==next.roomId||lobby.status!=='waiting')break;
     const saved=await rpc<Room>('configure',{roomId:next.roomId,configRevision:expectedRevision,...next.update});
     expectedRevision=saved.configRevision;
     if(roomRef.current?.id===next.roomId)updateRoom(saved);
    }
   }catch(e){
    queuedConfig.current=null;
    setError(e instanceof Error?e.message:'Die Duellkonfiguration konnte nicht gespeichert werden.');
    const fresh=await rpc<Room>('snapshot',{roomId:request.roomId}).catch(()=>null);
    if(fresh&&roomRef.current?.id===request.roomId)updateRoom(fresh);
   }finally{
    savingConfig.current=false;
    setPendingConfig(null);
   }
  })();
 };
 const roomAction=(action:string,payload:Record<string,unknown>={})=>run(async()=>{if(!roomRef.current||savingConfig.current)return;if(action==='next')setPreview(null);const value=await rpc<Room|null>(action,{roomId:roomRef.current.id,...payload});updateRoom(value);setReview(null);if(action==='leave')navigate('duel');if(value?.status==='completed'&&!value.colorFlag)setDuelStats(await rpc<DuelStats>('stats'));});
 const startSolo=(category?:Category)=>{const start=()=>{const round=createRound(soloRef.current,count,category);if(persist({...soloRef.current,round}))navigate('quiz');};if(solo.round?.status==='playing')setConfirm({text:'Eine Runde ist noch offen. Möchtest du sie durch eine neue Runde ersetzen?',run:start});else start();};
 const answerSolo=(index:number)=>{if(!soloRef.current.round)return;persist(recordRound(soloRef.current,answerRound(soloRef.current.round,index)));};
 const advanceSolo=()=>{setPreview(null);const r=soloRef.current.round;if(!r)return;const next=nextRound(r);if(persist(recordRound(soloRef.current,next))&&next.status==='completed')navigate('soloResult');};
 const saveDuelColorDraft=(id:string,position:number,hex:HexColor)=>{
  const key=id+':'+position;
  duelDraftRef.current={key,hex};
  try{localStorage.setItem('geoduel-color-flag-duel-draft-v1',JSON.stringify({key,hex}));}catch{/* The confirmed color is server-side. */}
 };
 const duelColorDraft=(id:string,position:number)=>{
  const key=id+':'+position;
  if(duelDraftRef.current?.key===key)return duelDraftRef.current.hex;
  try{
   const stored=JSON.parse(localStorage.getItem('geoduel-color-flag-duel-draft-v1')??'null');
   return stored?.key===key&&isHexColor(stored.hex)?stored.hex:undefined;
  }catch{return undefined;}
 };
 const startColorSolo=(n:number)=>{persistColor(newColorSolo(n,colorSoloRef.current??undefined));window.scrollTo({top:0});};
 const link=room?`${location.origin}/?join=${room.code}`:'';
 const share=()=>run(async()=>{if(navigator.share){try{await navigator.share({title:'GeoDuel – Spiel mit mir!',text:`Unser Raumcode: ${room?.code}`,url:link});return;}catch(e){if((e as Error).name==='AbortError')return;}}await navigator.clipboard.writeText(link);setNotice('Einladungslink kopiert.');});
 const intro=(eyebrow:string,title:string,subtitle:string)=><div className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>;
 const lengths=<div className="segmented" aria-label="Fragenanzahl">{([8,12,16] as const).map(n=><button key={n} aria-pressed={count===n} className={count===n?'selected':''} onClick={()=>setCount(n)}><strong>{n}</strong><span>{n===8?'Kurz':n===12?'Standard':'Ausführlich'}</span></button>)}</div>;
 const renderQuestion=(q:{category:Category;difficulty:number;prompt:string;options:string[];media:QuestionMediaData|null},cursor:number,total:number,points:number,feedback:{selected:number;correct:number;points:number;explanation:string;provenance?:QuestionResolution}|undefined,answer:(i:number)=>void,next:()=>void)=><>
 <div className="quiz-meta"><button className="icon-button" aria-label="Zur Übersicht" onClick={()=>navigate(view==='quiz'?'solo':'duel')}><ArrowLeft size={21}/></button><span>Frage <b>{cursor+1}</b> / {total}</span><span className="score"><Sparkles size={16}/>{points} Pkt.</span></div>
 <div className="progress" role="progressbar" aria-label="Quizfortschritt" aria-valuenow={cursor+1} aria-valuemin={0} aria-valuemax={total}><i style={{width:`${(cursor+1)/total*100}%`}}/></div>
 <div className="question-heading"><span className="category-chip"><CategoryIcon category={q.category} size={17}/>{categories[q.category].name}</span><span className="difficulty">{['','Leicht','Mittel','Schwer'][q.difficulty]} · {q.difficulty} {q.difficulty===1?'Punkt':'Punkte'}</span></div>
 {q.media&&q.media.type!=='city-map'&&!hasFlagOptions(q.media)&&<div className={`question-image ${q.category}`}><QuestionMedia media={q.media}/></div>}
 <h1 className="question-title">{hasMapMarkers(q.media)?cityMapPrompt(q.prompt):q.prompt}</h1>
 {q.media?.type==='city-map'&&<QuestionMedia media={q.media} options={q.options}
  location={feedback?.provenance?.cityLocation} correct={feedback?.correct} selected={feedback?.selected}
  onSelect={feedback?setPreview:answer} disabled={busy}/>}
 <div className={hasFlagOptions(q.media)?'answers flag-options':hasMapMarkers(q.media)&&!feedback?'answers marker-options':'answers'}>{q.options.map((option,i)=>{const cls=feedback?(i===feedback.correct?'correct':i===feedback.selected?'incorrect':'dim'):'';const letter=answerLetter(i);return <button key={i} disabled={busy} className={`answer ${cls}`} aria-label={feedback?`Entdecken: ${hasMapMarkers(q.media)?letter+', ':''}${option}`:hasFlagOptions(q.media)?`Flagge ${letter}`:undefined} onClick={()=>feedback?setPreview(i):answer(i)}><span className="letter">{letter}</span><AnswerOption option={option} media={q.media} revealed={Boolean(feedback)}/>{feedback&&i===feedback.correct?<CheckCircle2 size={22}/>:feedback&&i===feedback.selected?<X size={22}/>:null}</button>;})}</div>
 {feedback&&<AnswerDiscovery category={q.category} options={q.options} selected={preview} onSelect={setPreview} resolution={feedback.provenance}/>}
 {feedback?<div className={`feedback ${feedback.points?'good':'bad'}`} role="status"><strong>{feedback.points?`Richtig! +${feedback.points} ${feedback.points===1?'Punkt':'Punkte'}`:'Fast! Das ist die richtige Antwort:'}</strong><p>{feedback.points?feedback.explanation:q.options[feedback.correct]+'. '+feedback.explanation}</p><QuestionImageCredit credit={feedback.provenance?.imageCredit}/>
 {feedback.provenance?.sources?.[0]&&<a href={feedback.provenance.sources[0]} target="_blank" rel="noreferrer">Quelle ansehen ↗</a>}<Button onClick={next} disabled={busy}>{cursor+1===total?'Runde abschließen':'Nächste Frage'}<ArrowRight size={19}/></Button></div>:<p className="quiz-hint">Kein Zeitdruck. Nimm dir deinen Moment.</p>}
 </>;
 let content:ReactNode;
 if(view==='home')content=<>
 <div className="home-hero"><div><span className="eyebrow"><span className="live-dot"/>DEIN KLEINES WELTABENTEUER</span><h1>Eine Welt.<br/>Viele <em>Entdeckungen.</em></h1><p>Alleine Neues lernen. Gemeinsam messen.<br/>Geografie in deinem Tempo.</p><div className="hero-tags"><span>{Object.keys(categories).length} Kategorien</span><span>Ohne Zeitlimit</span></div></div><Globe/></div>
 <div className="section-heading"><h2>Wohin geht’s heute?</h2><span>Du entscheidest.</span></div>
 <div className="mode-grid"><button className="mode-card solo-card" onClick={()=>navigate('solo')}><div className="mode-top"><span className="mode-icon"><Compass size={27}/></span><span className="badge">DEIN TEMPO</span></div><h2>Singleplayer</h2><p>Ein schnelles Quiz oder gezielt trainieren.<br/>Entdecke, wie viel Welt in dir steckt.</p><span className="card-cta">Welt entdecken <ArrowRight size={19}/></span><div className="card-decoration"><Compass/></div></button><button className="mode-card duel-card" onClick={()=>navigate('duel')}><div className="mode-top"><span className="mode-icon"><Swords size={27}/></span><span className="badge">FÜR ZWEI</span></div><h2>1v1-Duell</h2><p>Gleiche Fragen. Zwei Perspektiven.<br/>Fordere deinen Lieblingsmenschen heraus.</p><span className="card-cta">Duell starten <ArrowRight size={19}/></span><div className="card-decoration"><Swords/></div></button></div>
 {solo.round?.status==='playing'&&<button className="resume-panel" onClick={()=>navigate('quiz')}><Play size={20}/><span><strong>Deine Runde wartet</strong><small>Frage {solo.round.cursor+1} von {solo.round.questions.length} · Singleplayer</small></span><ChevronRight size={20}/></button>}
 {room&&room.status!=='aborted'&&<button className="resume-panel" onClick={()=>navigate('room')}><Users size={20}/><span><strong>{room.status==='completed'?'Duellergebnis ansehen':'Duell fortsetzen'}</strong><small>Raum {room.code} · {room.players.map(p=>p.nickname).join(' & ')}</small></span><ChevronRight size={20}/></button>}
 <button className="mode-card atlas-entry" onClick={()=>navigate('atlas')}><span className="mode-icon"><BookOpen size={27}/></span><h2>Weltatlas</h2><p>195 Länder entdecken. Flaggen, Umrisse, Karten und Länderwissen – ohne Quiz und ohne Zeitlimit.</p><span className="card-cta">Atlas öffnen <ArrowRight size={19}/></span></button>
 <div className="discovery"><span className="small-icon"><Mountain/></span><div><span className="eyebrow">EIN BISSCHEN WEITER DENKEN</span><p>Die Welt ist voller Aha-Momente.<br/><strong>Dein nächster wartet schon.</strong></p></div><span className="discovery-number">{questions.filter(q=>q.enabled).length}<span>Fragen</span></span></div>
 </>;
 else if(view==='atlas')content=<Suspense fallback={<p role="status">Weltatlas wird geöffnet …</p>}><WorldAtlas/></Suspense>;
 else if(view==='solo')content=<>{intro('DEIN PERSÖNLICHER ENTDECKERPFAD','Hallo, Welt.','Einmal quer über den Globus oder ganz gezielt Neues lernen.')}
 {solo.round?.status==='playing'&&<button className="resume-panel" onClick={()=>navigate('quiz')}><Play/><span><strong>Offene Runde fortsetzen</strong><small>Frage {solo.round.cursor+1} von {solo.round.questions.length}</small></span><ChevronRight/></button>}
 <button className="category-card cf-entry" onClick={()=>navigate('colorSolo')}>
   <span className="category-icon"><Palette/></span><span><strong>Color the Flag</strong>
   <p>{colorSolo?(colorSolo.cursor<colorSolo.puzzles.length?'Farbspiel fortsetzen':'Letztes Farbergebnis ansehen'):'Wie genau triffst du die Originalfarbe?'}</p></span><ChevronRight size={19}/>
 </button>
 <section className="panel quick-panel"><div className="section-heading"><div><span className="eyebrow">EINFACH LOSLEGEN</span><h2>Schnelles Quiz</h2></div><span className="small-icon mint"><Sparkles/></span></div><p>Vier zufällige Kategorien. Jede Runde eine neue Reise.</p>{lengths}<Button onClick={()=>startSolo()}><Play size={19}/>Quiz starten<ArrowRight size={19}/></Button></section>
 <div className="section-heading"><div><h2>Kategorie-Training</h2><p>Ein Thema. Deine nächste Stärke.</p></div><span className="badge">{count} FRAGEN</span></div><div className="category-grid">{(Object.keys(categories) as Category[]).map(c=>{const records=solo.records.filter(r=>r.mode==='training'&&r.category===c);const total=records.reduce((s,r)=>s+r.total,0);const correct=records.reduce((s,r)=>s+r.correct,0);return <button className="category-card" key={c} onClick={()=>startSolo(c)}><span className={`category-icon ${c}`}><CategoryIcon category={c}/></span><div><h3>{categories[c].name}</h3><p>{categories[c].description}</p><small>{total?`${pct(correct,total)} % richtig · ${records.length} Runden`:'Bereit für deine erste Runde'}</small></div><ChevronRight size={18}/></button>;})}</div></>;
 else if(view==='colorSolo'){
  const game=colorSolo;
  if(!game)content=<section className="cf-setup">
   <div className="page-intro"><span className="eyebrow"><Palette/>Singleplayer</span><h1>Color the Flag</h1>
   <p>Triff die Originalfarbe der Flagge mit den drei Farbreglern.</p></div>
   <div className="panel"><ColorFlagCount value={colorCount} onChange={setColorCount}/>
    <Button onClick={()=>startColorSolo(colorCount)}><Play size={19}/>Farbspiel starten</Button></div>
  </section>;
  else if(game.cursor===game.puzzles.length){
   const turns=game.puzzles.map((puzzle,i)=>({...puzzle,answers:[{playerId:'solo',...colorFeedback(puzzle,game.guesses[i])}]}));
   content=<ColorFlagResults turns={turns} players={[{id:'solo',nickname:'Deine Farbe',...colorTotals(turns.map(turn=>turn.answers[0].points))}]}
    setup={<div className="panel cf-next-setup"><ColorFlagCount value={colorCount} onChange={setColorCount}/></div>}
    onAgain={()=>startColorSolo(colorCount)} onBack={()=>navigate('solo')}/>;
  }else{
   const puzzle=game.puzzles[game.cursor],guess=game.guesses[game.cursor];
   content=<ColorFlagRound key={puzzle.id} puzzle={puzzle} position={game.cursor} total={game.puzzles.length}
    draft={colorSoloRef.current?.draft} feedback={guess?colorFeedback(puzzle,guess):undefined} onBack={()=>navigate('solo')}
    onDraft={hex=>{
     const current=colorSoloRef.current;
     if(!current||current.guesses.length!==current.cursor||current.draft===hex)return;
     // Keep the picker responsive and persist its draft independently of the React tree.
     colorSoloRef.current={...current,draft:hex};
     try{localStorage.setItem(colorSoloKey,JSON.stringify(colorSoloRef.current));}catch{}
    }}
    onConfirm={hex=>persistColor(submitColorSolo(colorSoloRef.current!,hex))}
    onNext={()=>{persistColor(nextColorSolo(colorSoloRef.current!));window.scrollTo({top:0});}}/>;
  }
 }
 else if(view==='quiz'&&solo.round){const r=solo.round,q=r.questions[r.cursor],a=r.answers[r.cursor];content=renderQuestion(q,r.cursor,r.questions.length,r.answers.reduce((s,a)=>s+a.points,0),a?{...a,correct:q.correct,explanation:q.explanation,provenance:q.provenance}:undefined,answerSolo,advanceSolo);}
 else if(view==='soloResult'&&solo.round){const r=solo.round;const record=solo.records.find(x=>x.id===r.id);content=<><div className="result-hero"><span className="result-medal"><Trophy size={42}/></span><span className="eyebrow">DEINE ENTDECKUNGSREISE</span><h1>{record&&pct(record.correct,record.total)>=75?'Stark entdeckt!':'Wieder etwas gelernt.'}</h1><p>{r.mode==='training'?categories[r.category!].name:'Schnelles Quiz'} · {r.questions.length} Fragen</p></div><div className="metrics panel"><Metric value={`${record?.points??0} / ${record?.maxPoints??0}`} label="Punkte"/><Metric value={`${pct(record?.correct??0,record?.total??0)} %`} label="Trefferquote"/><Metric value={`${record?.correct??0} / ${record?.total??0}`} label="Richtig"/></div><div className="result-actions"><Button onClick={()=>startSolo(r.category)}><RotateCcw size={19}/>Noch eine Runde</Button><Button secondary onClick={()=>navigate('solo')}>Zur Übersicht</Button></div><div className="section-heading"><h2>Deine Antworten</h2><span>{record?.correct} richtig</span></div>{r.questions.map((q,i)=><details key={q.id} className="review-item"><summary><span className={r.answers[i]?.points?'text-mint':'text-red'}>{r.answers[i]?.points?<CheckCircle2 size={19}/>:<X size={19}/>}</span><span>{hasMapMarkers(q.media)?cityMapPrompt(q.prompt):q.prompt}</span><ChevronRight size={17}/></summary><p>Deine Antwort: <strong>{hasMapMarkers(q.media)&&r.answers[i]?answerLetter(r.answers[i].selected)+' – ':''}{q.options[r.answers[i]?.selected]}</strong></p><p>Richtig: <strong>{hasMapMarkers(q.media)?answerLetter(q.correct)+' – ':''}{q.options[q.correct]}</strong></p><p>{q.explanation}</p>{(q.category==='germany'||hasFlagOptions(q.media)||q.media?.type==='city-map'||q.provenance.cityChoices||q.provenance.comparison)&&<SoloReviewOptions question={q} selected={r.answers[i]?.selected}/>}</details>)}</>;}
 else if(view==='duel')content=<>{intro('GEMEINSAM DIE WELT ENTDECKEN','Zwei Köpfe. Ein Duell.','Gleiche Fragen, euer eigenes Tempo. Die Spannung bleibt bis zum Schluss.')}
 {room&&room.status!=='aborted'&&<Button secondary onClick={()=>navigate('room')}><Play size={18}/>{room.status==='completed'?'Letztes Ergebnis ansehen':`Duell ${room.code} fortsetzen`}</Button>}
 {room?.status==='playing'&&room.colorFlag&&<button className="text-button" disabled={busy||!online} onClick={()=>setConfirm({text:'Möchtest du das laufende Duell wirklich verlassen?',run:()=>roomAction('leave')})}>Laufendes Farbduell verlassen</button>}
 <section className="panel"><div className="section-heading"><h2>Dein Gastprofil</h2><UserRound size={22}/></div><label className="label" htmlFor="nickname">Wie sollen wir dich nennen?</label><input id="nickname" maxLength={24} autoComplete="nickname" value={nameDraft} onChange={e=>setNameDraft(e.target.value)} placeholder="Dein Spielername"/><p className="fine-print">Kein Konto, kein Passwort. Dein Gastprofil bleibt in diesem Browser gespeichert.</p></section>
 <div className="duel-grid"><section className="panel"><span className="small-icon mint"><Plus/></span><h2>Neues Duell</h2><p>Erstelle einen Raum und lade jemanden ein.</p><div className="segmented cf-mode-pick" role="group" aria-label="Duellmodus">
   <button aria-pressed={duelMode==='quiz'} className={duelMode==='quiz'?'selected':''} onClick={()=>setDuelMode('quiz')}><Compass size={18}/>Quiz</button>
   <button aria-pressed={duelMode==='color'} className={duelMode==='color'?'selected':''} onClick={()=>setDuelMode('color')}><Palette size={18}/>Color the Flag</button>
  </div>{duelMode==='color'&&<ColorFlagCount value={duelColorCount} onChange={setDuelColorCount} disabled={busy}/>}
  <Button disabled={busy||!online} onClick={()=>run(async()=>{await ensureGuest();
   const payload=duelMode==='color'?{mode:'color-flag',flagCount:duelColorCount}:{perCategory:3};
   updateRoom(await rpc<Room>('create',payload));navigate('room');
  })}><Plus size={19}/>Raum erstellen</Button></section><section className="panel"><span className="small-icon"><Users/></span><h2>Raum beitreten</h2><p>Vier Ziffern. Und ihr seid verbunden.</p><label className="label" htmlFor="room-code">Raumcode</label><input id="room-code" className="code-input" type="text" inputMode="numeric" pattern="[0-9]{4}" autoComplete="off" maxLength={4} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,4))} placeholder="0000"/><Button secondary disabled={busy||!online||code.length!==4} onClick={()=>run(async()=>{await ensureGuest();updateRoom(await rpc<Room>('join',{code}));history.replaceState(null,'',location.pathname);navigate('room');})}>Beitreten<ArrowRight size={19}/></Button></section></div><p className="fine-print center"><Swords size={15}/>Die gegnerischen Punkte seht ihr erst nach dem Duell.</p></>;
 else if(view==='room'&&room){const me=room.players.find(p=>p.id===user?.id),other=room.players.find(p=>p.id!==user?.id);if(room.status==='aborted')content=<section className="panel empty"><Swords size={40}/><h1>Duell beendet</h1><p>Der Raum wurde verlassen oder ist abgelaufen. Es zählt nicht zur Siegstatistik.</p><Button onClick={()=>{updateRoom(null);navigate('duel');}}>Neues Duell</Button></section>;
 else if(room.status==='waiting'){
 const pending=pendingConfig?.roomId===room.id?pendingConfig.update:null;
 const counts=pending?'questionCounts' in pending?pending.questionCounts:null:duelDistribution(room);
 const perCategory=pending&&'perCategory' in pending?pending.perCategory:room.perCategory;
 const host=room.host===user?.id;
 const valid=Boolean(room.colorFlag)||counts===null||validDuelLength(room.total);
 content=<>{intro('EURE REISE BEGINNT HIER','Duell-Lobby','Ladet euch ein und macht euch bereit.')}<section className="panel lobby-code"><span className="eyebrow">DEIN RAUMCODE</span><strong>{room.code}</strong><div className="inline-actions"><Button secondary onClick={()=>run(async()=>{await navigator.clipboard.writeText(room.code);setNotice('Raumcode kopiert.');})}><Copy size={17}/>Kopieren</Button><Button onClick={share}><Share2 size={17}/>Einladen</Button></div></section>{room.colorFlag?<section className="panel cf-lobby-mode"><span className="small-icon mint"><Palette/></span><div><h2>Color the Flag</h2><p>{room.colorFlag.count} Flaggen · ohne Zeitlimit</p></div></section>:<DuelConfiguration counts={counts} perCategory={perCategory} host={host}
 disabled={busy||!online} saving={Boolean(pending)} onChange={configureDuel}
 icon={category=><CategoryIcon category={category} size={17}/>}/>}<section className="panel"><div className="section-heading"><h2>Spieler</h2><span>{room.players.length} / 2</span></div>{room.players.map(p=><div key={p.id} className="player"><span className="avatar">{p.nickname.slice(0,1).toUpperCase()}</span><div><strong>{p.nickname}{p.id===user?.id?' (du)':''}</strong><small>{p.id===room.host?'Host':'Entdecker'}</small></div><span className={p.ready?'ready':'muted'}>{p.ready?<><Check size={16}/>Bereit</>:'Noch nicht bereit'}</span></div>)}{!other&&<div className="player muted"><span className="avatar"><UserRound/></span><span>Warten auf deinen Mitspieler …</span></div>}</section><Button secondary disabled={busy||!online||Boolean(pending)||(!me?.ready&&!valid)} onClick={()=>roomAction('ready',{ready:!me?.ready,configRevision:room.configRevision})}>{me?.ready?'Bereit zurücknehmen':<><Check size={19}/>Ich bin bereit</>}</Button>{room.host===user?.id&&<Button disabled={busy||!online||Boolean(pending)||!valid||room.players.length!==2||!room.players.every(p=>p.ready)} onClick={()=>roomAction('start')}><Play size={19}/>Duell starten</Button>}<button className="text-button" disabled={busy||Boolean(pending)} onClick={()=>setConfirm({text:'Möchtest du diesen Raum verlassen?',run:()=>roomAction('leave')})}>Raum verlassen</button></>;}
 else if(room.colorFlag){
  const game=room.colorFlag;
  if(game.result){
   const players=[...game.result.players].sort((a,b)=>Number(b.id===user?.id)-Number(a.id===user?.id));
   content=<ColorFlagResults turns={game.result.turns} players={players} onAgain={()=>roomAction('rematch')}
    onBack={()=>navigate('duel')} disabled={busy||!online}/>;
  }else if(room.finished){
   content=<section className="panel empty waiting"><span className="result-medal"><Check size={40}/></span>
    <h1>Deine Farben stehen fest.</h1><p>{other?.nickname??'Dein Mitspieler'} spielt noch.</p>
    <div className="wait-progress"><strong>{other?.progress??0} / {room.total}</strong><span>Flaggen bestätigt</span></div>
    <p>Das gemeinsame Ergebnis erscheint, sobald ihr beide fertig seid.</p>
    <Button secondary onClick={()=>navigate('duel')}>Zur Duellübersicht</Button>
    <button className="text-button" disabled={busy||!online} onClick={()=>setConfirm({text:'Möchtest du das laufende Duell wirklich verlassen?',run:()=>roomAction('leave')})}>Duell verlassen</button>
   </section>;
  }else if(game.puzzle){
   content=<ColorFlagRound key={room.id+':'+room.cursor} puzzle={game.puzzle} position={room.cursor} total={room.total}
    draft={duelColorDraft(room.id,room.cursor)} feedback={game.feedback} busy={busy} offline={!online} opponent={other}
    onBack={()=>navigate('duel')} onDraft={hex=>saveDuelColorDraft(room.id,room.cursor,hex)}
    onConfirm={hex=>roomAction('answer',{position:room.cursor,hex})}
    onNext={()=>{roomAction('next',{position:room.cursor});window.scrollTo({top:0});}}/>;
  }else content=<section className="panel empty"><Palette/><h1>Duell wird geladen</h1></section>;
 }
 else if(room.status==='playing'&&room.finished)content=<section className="panel empty waiting"><span className="result-medal"><Check size={40}/></span><span className="eyebrow">DEIN TEIL IST GESCHAFFT</span><h1>Gut gespielt.</h1><p>{other?.nickname??'Dein Mitspieler'} ist noch auf Entdeckungsreise.</p><div className="wait-progress"><strong>{other?.progress??0} / {room.total}</strong><span>Fragen beantwortet</span><div className="progress"><i style={{width:`${(other?.progress??0)/room.total*100}%`}}/></div></div><p className="fine-print">Du hast {room.points} Punkte. Das gemeinsame Ergebnis erscheint automatisch.</p><Button secondary onClick={()=>navigate('home')}>Zur Startseite</Button></section>;
 else if(room.status==='playing'&&room.question)content=<>{renderQuestion(room.question,room.cursor,room.total,room.points,room.feedback,i=>roomAction('answer',{position:room.cursor,option:i}),()=>roomAction('next',{position:room.cursor}))}<p className="opponent-progress"><Users size={15}/>{other?.nickname}: {other?.progress??0} / {room.total} beantwortet · Punkte verborgen</p></>;
 else if(room.result){const distribution=duelDistribution(room);const currentReview=review?.roomId===room.id?review.questions:null;const a=room.result.players.find(p=>p.id===user?.id)!,b=room.result.players.find(p=>p.id!==user?.id)!;const pair=duelStats?.history.filter(h=>h.opponent.id===b.id)??[];content=<><div className="result-hero"><span className="result-medal"><Trophy size={42}/></span><span className="eyebrow">EURE WELTREISE IN ZAHLEN</span><h1>{a.points>b.points?'Du hast gewonnen!':a.points===b.points?'Auf Augenhöhe.':'Gut gekämpft!'}</h1><p>{a.points===b.points?'Ein Unentschieden – Zeit für eine Revanche?':a.points>b.points?'Diese Runde gehört dir.':'Die nächste Runde wartet auf dich.'}</p>{distribution&&<p className="duel-result-distribution">{duelCategories.filter(c=>distribution[c]).map(c=>`${distribution[c]} ${categories[c].name}`).join(' · ')}</p>}</div><section className="panel versus"><div><span className="avatar">{a.nickname.slice(0,1)}</span><h3>{a.nickname}</h3><strong>{a.points}</strong><small>{a.correct} richtig</small></div><span>:</span><div><span className="avatar">{b.nickname.slice(0,1)}</span><h3>{b.nickname}</h3><strong>{b.points}</strong><small>{b.correct} richtig</small></div></section><section className="panel"><h2>Eure 1v1-Bilanz</h2><p>{a.nickname} & {b.nickname}</p><div className="metrics"><Metric value={pair.filter(x=>x.me.points>x.opponent.points).length} label="Deine Siege"/><Metric value={pair.filter(x=>x.me.points===x.opponent.points).length} label="Unentschieden"/><Metric value={pair.filter(x=>x.me.points<x.opponent.points).length} label="Gegner-Siege"/></div></section><Button disabled={busy} onClick={()=>roomAction('rematch')}><RotateCcw size={19}/>Revanche</Button><Button secondary disabled={busy} aria-expanded={currentReview!==null} onClick={()=>{
  if(currentReview){setReview(null);return;}
  void run(async()=>{const questions=await rpc<DuelReviewQuestion[]>('review',{roomId:room.id});setReview({roomId:room.id,questions});});
 }}><BookOpen size={19}/>{currentReview?'Antworten ausblenden':'Antworten ansehen'}</Button>
 {currentReview&&<DuelReview key={room.id} questions={currentReview} players={[a,b]} ownId={a.id}/>}</>;}
 }
 else if(view==='stats')content=<>{intro('JEDER AHA-MOMENT ZÄHLT','Deine Entdeckungen.','Ein Blick auf das, was du schon weißt – und was noch kommt.')}<div className="tabs"><button className={statTab==='solo'?'active':''} onClick={()=>setStatTab('solo')}><Compass size={18}/>Singleplayer</button><button className={statTab==='duel'?'active':''} onClick={()=>{setStatTab('duel');if(user)void run(async()=>setDuelStats(await rpc<DuelStats>('stats')));}}><Swords size={18}/>1v1-Duelle</button></div>{statTab==='solo'?<><div className="metrics panel"><Metric value={summary.played} label="Runden"/><Metric value={`${summary.accuracy} %`} label="Trefferquote"/><Metric value={summary.points} label="Punkte"/></div><div className="section-heading"><h2>Deine Kategorien</h2><span>Solo · getrennt von Duellen</span></div>{(Object.keys(categories) as Category[]).map(c=>{const agg=solo.records.reduce((s,r)=>({correct:s.correct+(r.categories[c]?.correct??0),total:s.total+(r.categories[c]?.total??0)}),{correct:0,total:0});const training=solo.records.filter(r=>r.category===c);const best=Math.max(0,...training.map(r=>pct(r.correct,r.total)));return <div className="stat-category panel" key={c}><span className={`category-icon ${c}`}><CategoryIcon category={c}/></span><div><strong>{categories[c].name}</strong><span>{agg.correct} / {agg.total} richtig · Training-Bestwert {best} %</span><div className="progress"><i style={{width:`${pct(agg.correct,agg.total)}%`}}/></div></div><b>{pct(agg.correct,agg.total)} %</b></div>;})}<h2>Letzte Runden</h2>{!solo.records.length&&<p className="empty-note">Deine erste Entdeckungsreise wartet. Starte ein Quiz!</p>}{solo.records.slice(0,20).map(r=><div className="history-item" key={r.id}><span className="small-icon"><Compass size={20}/></span><div><strong>{r.category?categories[r.category].name:'Schnelles Quiz'}</strong><small>{date(r.date)} · {r.total} Fragen · {pct(r.correct,r.total)} % richtig</small></div><b>{r.points}<small> / {r.maxPoints} Pkt.</small></b></div>)}</>:<><div className="metrics panel"><Metric value={duelStats?.wins??0} label="Siege"/><Metric value={duelStats?.draws??0} label="Unentschieden"/><Metric value={duelStats?.losses??0} label="Niederlagen"/></div><p className="fine-print">Nur vollständig abgeschlossene 1v1-Duelle zählen hier. Singleplayer-Ergebnisse bleiben getrennt.</p>{!user?<section className="panel empty"><Users size={35}/><h2>Gemeinsam anfangen</h2><p>Dein Duellprofil entsteht bei deinem ersten Raumbeitritt.</p><Button onClick={()=>navigate('duel')}>Zum Duell</Button></section>:<><div className="metrics"><Metric value={duelStats?.played??0} label="Duelle"/><Metric value={`${pct(duelStats?.correct??0,duelStats?.answers??0)} %`} label="Trefferquote"/><Metric value={duelStats?.points??0} label="Punkte"/></div><h2>Deine Duelle</h2>{duelStats?.history.map(r=><button className="history-item history-button" key={r.id} onClick={()=>run(async()=>{updateRoom(await rpc<Room>('snapshot',{roomId:r.id}));navigate('room');})}><span className="small-icon"><Swords size={20}/></span><div><strong>Gegen {r.opponent.nickname}</strong><small>{date(r.date)} · {r.me.points>r.opponent.points?'Gewonnen':r.me.points===r.opponent.points?'Unentschieden':'Verloren'}</small></div><b>{r.me.points} : {r.opponent.points}</b></button>)}</>}</>}</>;
 else if(view==='profile')content=<>{intro('DEIN PLATZ IM ATLAS','Einfach du.','Kein Pflichtkonto. Keine Umwege.')}<section className="panel"><h2>Einstellungen</h2><p className="fine-print">GeoDuel · Version {APP_VERSION}</p><h3>Dein Spielername</h3><label className="label" htmlFor="profile-name">Name</label><input id="profile-name" autoComplete="nickname" maxLength={24} value={nameDraft} onChange={e=>setNameDraft(e.target.value)} placeholder="Dein Name"/><Button disabled={busy||nameDraft.trim().length<2} onClick={()=>run(async()=>{if(user)await ensureGuest();else{localStorage.setItem('geoduel-nickname',nameDraft.trim());setNickname(nameDraft.trim());}setNotice('Spielername gespeichert.');})}>Namen speichern<Check size={18}/></Button></section><section className="panel install-panel"><span className="small-icon mint"><Download/></span><h2>Die Welt in deiner Tasche.</h2><p>Installiere GeoDuel auf deinem Startbildschirm. Ganz ohne App Store.</p>{install?<Button onClick={()=>run(async()=>{await install.prompt();await install.userChoice;setInstall(null);})}><Download size={18}/>GeoDuel installieren</Button>:<><h3>iPhone & iPad</h3><p>In Safari: Teilen → „Zum Home-Bildschirm“ → Hinzufügen.</p><h3>Android & Desktop</h3><p>Im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.</p></>}<p className="fine-print">Singleplayer funktioniert nach dem ersten vollständigen Laden auch offline. Duelle benötigen Internet.</p></section><section className="panel"><h2>Dein Fortschritt bleibt bei dir.</h2><p>Singleplayer-Runden und Bestwerte werden auf diesem Gerät in diesem Browser gespeichert. Dein anonymes Duellprofil und deine 1v1-Bilanz liegen auf dem Spielserver.</p><p className="fine-print">Beim Löschen der Browserdaten kann der Gastzugang verloren gehen. APK, andere Browser und neue Geräte verwenden eigene Gastprofile.</p></section><details className="panel licenses"><summary>Quellen & Lizenzen</summary><p>195 Staatsflaggen mit acht Fragevarianten und 41 zusätzliche Gebietsflaggen als eigene Kategorie. Deutschland-Quellen: BKG und Destatis, GeoNames, Landesbehörden, Bundesamt für Naturschutz, Deutsche UNESCO-Kommission und Kraftfahrt-Bundesamt. Neue Flaggen: Flagpedia/Wikimedia Commons (Public Domain), historische Flaggen: flag-icons (MIT). Quellen je Auflösung. Karten und Länderumrisse: Natural Earth (Public Domain). Sehenswürdigkeiten: vorhandene eigene SVG-Illustrationen (CC0) und UNESCO-Standortdaten; zusätzliche Stätten mit lizenzierten Fotos oder als Textfragen. Stadtzuordnungen nach GeoNames (CC BY 4.0). Länderfakten: mledoze/countries (ODbL 1.0), Hauptstädte mit UN-Tabelle abgeglichen, Stadtoptionen nach UN WUP 2025. Bevölkerungsfragen: UN WPP 2024 (Projektion 2025) und UN WUP 2025 (urbane Zentren nach DEGURBA), CC BY 3.0 IGO. Ländervergleiche nach World Development Indicators (Weltbank, 2023). Schriftarten: DM Sans und Manrope (OFL).</p><a href="https://github.com/flegik/geo-duel" target="_blank" rel="noreferrer">Quellcode auf GitHub ↗</a></details></>;
 else content=<section className="panel empty"><Compass size={40}/><h2>Auf zu neuen Entdeckungen.</h2><Button onClick={()=>navigate('home')}>Zur Startseite</Button></section>;
 const isQuiz=view==='quiz'||(view==='colorSolo'&&Boolean(colorSolo&&colorSolo.cursor<colorSolo.puzzles.length))||(view==='room'&&room?.status==='playing'&&!room.finished);
 return <div className="app-shell"><header className="topbar"><button className="wordmark" onClick={()=>navigate('home')} aria-label="GeoDuel Startseite"><img className="official-brand-icon" src="/brand/geoduel-logo.png?v=official1" alt="" width="44" height="44"/><span>Geo<span>Duel</span></span></button><span className="topbar-caption">DEINE WELT. DEIN TEMPO.</span><button className="profile-pill" onClick={()=>navigate('profile')}><UserRound size={17}/><span>{nickname||'Entdecker'}</span></button></header>{!online&&<div className="offline-banner" role="status"><WifiOff size={16}/>Du bist offline. Singleplayer ist weiter verfügbar.</div>}{view!=='home'&&!isQuiz&&<div className="back-row"><button className="back-button" onClick={()=>navigate(view==='soloResult'||view==='colorSolo'?'solo':'home')}><ArrowLeft size={17}/> {view==='soloResult'||view==='colorSolo'?'Singleplayer':'Startseite'}</button>{busy&&<LoaderCircle className="spin" size={18}/>}</div>}
 <PwaUpdate blocked={busy||(view==='colorSolo'&&isQuiz)||solo.round?.status==='playing'||room?.status==='playing'||room?.status==='waiting'}/><main className={isQuiz?'quiz-main':''}><AnimatePresence mode="wait"><motion.div key={view} initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.17}}>{content}</motion.div></AnimatePresence></main>
 {error&&<div className="error-banner" role="alert"><span>{error}</span><button aria-label="Fehlermeldung schließen" onClick={()=>setError('')}><X size={20}/></button></div>}{notice&&<div className="toast" role="status"><CheckCircle2 size={18}/>{notice}</div>}{busy&&<div className="busy-pill" role="status"><LoaderCircle className="spin" size={17}/>Wird verbunden …</div>}
 {!isQuiz&&<><footer className="footer-note"><img src="/brand/geoduel-logo.png?v=official1" alt="" width="20" height="20"/>Ein kleines Stück Welt. Jeden Tag.</footer><nav className="bottom-nav" aria-label="Hauptnavigation">{([{id:'home',label:'Entdecken',Icon:Home},{id:'solo',label:'Singleplayer',Icon:Compass},{id:'duel',label:'Duell',Icon:Swords},{id:'stats',label:'Statistik',Icon:BarChart3},{id:'profile',label:'Profil',Icon:UserRound}] as const).map(({id,label,Icon})=><button key={id} className={view===id||(id==='duel'&&view==='room')||(id==='solo'&&(view==='soloResult'||view==='colorSolo'))?'active':''} onClick={()=>navigate(id)}><Icon size={21}/><span>{label}</span></button>)}</nav></>}
 {confirm&&<div className="modal-backdrop" onClick={()=>setConfirm(null)}><section className="modal panel" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={e=>e.stopPropagation()}><h2 id="confirm-title">Kurz innehalten.</h2><p>{confirm.text}</p><Button onClick={()=>{const fn=confirm.run;setConfirm(null);fn();}}>Ja, fortfahren</Button><Button secondary onClick={()=>setConfirm(null)}>Zurück</Button></section></div>}</div>;
}
