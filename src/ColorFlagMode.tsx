import {ArrowLeft, Check, ChevronDown, Minus, Palette, Plus, RotateCcw, Trophy} from 'lucide-react';
import {memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {getColorFlag, maxColorFlags, minColorFlags, type ColorDuelResult, type ColorFeedback,
  type ColorFlag, type ColorPuzzle, type ColorTurn} from './colorFlagGame';
import {editableFlagPaint, replaceFlagPaint} from './colorFlagSvg';
import {hexToHsv, hsvToHex, type HexColor, type HsvColor} from './colorScoring';
import './colorFlag.css';

const number = new Intl.NumberFormat('de-DE', {maximumFractionDigits: 2});
const totalNumber = new Intl.NumberFormat('de-DE', {maximumFractionDigits: 4});
const compiled = new Map<string, Promise<string>>();
const hueTrack = 'linear-gradient(90deg, #F00, #FF0, #0F0, #0FF, #00F, #F0F, #F00)';

function flagSource(flag: ColorFlag) {
  let asset = compiled.get(flag.asset);
  if (!asset) {
    asset = (async () => {
      const response = await fetch(flag.asset);
      if (!response.ok) throw Error('Flag asset unavailable');
      const bytes = await response.arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const hash = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
      if (hash !== flag.sha256) throw Error('Flag asset failed integrity check');
      return replaceFlagPaint(new TextDecoder().decode(bytes), flag, editableFlagPaint);
    })().catch(error => {
      compiled.delete(flag.asset);
      throw error;
    });
    compiled.set(flag.asset, asset);
  }
  return asset;
}

const FlagVector = memo(function FlagVector({source}: {source: string}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = ref.current!;
    const shadow = host.shadowRoot ?? host.attachShadow({mode: 'open'});
    // Keep asset styles and internal svg IDs scoped to this copy of the flag.
    shadow.innerHTML = '<style>svg{display:block;width:100%;height:100%}</style>' + source;
  }, [source]);
  return <div ref={ref} className="cf-vector"/>;
});

function ColorFlagImage({flag, hex, label, onReady}: {
  flag: ColorFlag; hex?: HexColor; label: string; onReady?: (ready: boolean) => void;
}) {
  const [state, setState] = useState<{svg: string} | 'error' | null>(null);
  const [attempt, retry] = useState(0);
  const editable = hex !== undefined;
  useEffect(() => {
    if (!editable) return;
    let active = true;
    setState(null);
    onReady?.(false);
    void flagSource(flag).then(svg => {
      if (active) {
        setState({svg});
        onReady?.(true);
      }
    }).catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, [flag, editable, attempt, onReady]);
  const style = {aspectRatio: flag.ratio, '--cf-flag-ratio': flag.ratio, '--flag-paint': hex} as CSSProperties;
  if (!editable) return <img className="cf-flag-image" alt={label} src={flag.asset} style={style}/>;
  return <div className="cf-flag-image" style={style}>
    {state === 'error' ? <div className="cf-asset-status" role="status">
      <span>Flagge konnte nicht geladen werden.</span>
      <button className="text-button" onClick={() => retry(attempt + 1)}>Erneut laden</button>
    </div> : state ? <div className="cf-flag-surface" role="img" aria-label={label}><FlagVector source={state.svg}/></div> :
      <span className="cf-asset-status" role="status">Flagge wird geladen …</span>}
  </div>;
}

export function ColorFlagCount({value, onChange, disabled = false}: {
  value: number; onChange: (value: number) => void; disabled?: boolean;
}) {
  return <div className="cf-count" role="group" aria-label="Anzahl der Flaggen">
    <span>Flaggen pro Spiel</span>
    <div>
      <button type="button" className="icon-button" disabled={disabled || value <= minColorFlags}
        aria-label="Eine Flagge weniger" onClick={() => onChange(value - 1)}><Minus size={18}/></button>
      <output aria-live="polite">{value}</output>
      <button type="button" className="icon-button" disabled={disabled || value >= maxColorFlags}
        aria-label="Eine Flagge mehr" onClick={() => onChange(value + 1)}><Plus size={18}/></button>
    </div>
  </div>;
}

const axes = [
  {key: 'h', label: 'Farbton', max: 360, unit: '°'},
  {key: 's', label: 'Sättigung', max: 100, unit: ' %'},
  {key: 'v', label: 'Helligkeit', max: 100, unit: ' %'},
] as const;

function ColorPicker({hsv, onChange, disabled}: {
  hsv: HsvColor; onChange: (next: HsvColor) => void; disabled: boolean;
}) {
  const saturation = 'linear-gradient(90deg, ' + hsvToHex({...hsv, s: 0}) + ', ' + hsvToHex({...hsv, s: 100}) + ')';
  const brightness = 'linear-gradient(90deg, #000, ' + hsvToHex({...hsv, v: 100}) + ')';
  const tracks = {h: hueTrack, s: saturation, v: brightness};
  return <div className="cf-controls">
    {axes.map(({key, label, max, unit}) => <label key={key} className="cf-slider">
      <span><strong>{label}</strong><span>{number.format(Math.round(hsv[key] * 10) / 10)}{unit}</span></span>
      <input type="range" min="0" max={max} step="0.1" value={hsv[key]} disabled={disabled}
        aria-label={label} style={{'--cf-track': tracks[key]} as CSSProperties}
        onChange={event => onChange({...hsv, [key]: event.target.valueAsNumber})}/>
    </label>)}
  </div>;
}

function FlagComparison({flag, reference, guesses}: {
  flag: ColorFlag; reference: HexColor; guesses: {label: string; hex: HexColor; points?: number}[];
}) {
  return <div className="cf-comparison" style={{'--cf-compare-columns': guesses.length + 1} as CSSProperties}>
    {[{label: 'Original', hex: reference}, ...guesses].map((item, index) => <figure key={index}>
      <div className="cf-comparison-stage"><ColorFlagImage flag={flag} hex={index ? item.hex : undefined}
        label={item.label + ' – Flagge von ' + flag.name}/></div>
      <figcaption>
        <span className="cf-swatch" style={{backgroundColor: item.hex}}/>
        <span>{item.label}<code>{item.hex}</code>
          {'points' in item && item.points !== undefined && <strong>{number.format(item.points)} / 20</strong>}</span>
      </figcaption>
    </figure>)}
  </div>;
}

export function ColorFlagRound({puzzle, position, total, draft, feedback, busy, offline, onDraft, onConfirm, onNext, onBack, opponent}: {
  puzzle: ColorPuzzle; position: number; total: number; draft?: HexColor; feedback?: ColorFeedback;
  busy?: boolean; offline?: boolean; onDraft: (value: HexColor) => void; onConfirm: (value: HexColor) => void;
  onNext: () => void; onBack: () => void; opponent?: {nickname: string; progress: number};
}) {
  const flag = getColorFlag(puzzle.id);
  const [hsv, setHsv] = useState(() => hexToHsv(draft ?? puzzle.start));
  const [ready, setReady] = useState(false);
  const hex = hsvToHex(hsv);
  const change = (value: HsvColor) => {
    setHsv(value);
    onDraft(hsvToHex(value));
  };
  return <section className="cf-round">
    <div className="quiz-meta cf-meta">
      <button className="icon-button" onClick={onBack} aria-label="Zur Modusauswahl"><ArrowLeft size={20}/></button>
      <span><Palette size={18}/> Color the Flag</span><strong>Flagge {position + 1} / {total}</strong>
    </div>
    <progress className="cf-progress" value={position + Number(Boolean(feedback))} max={total} aria-label="Gespielte Flaggen"/>
    <h1>{flag.name}</h1>
    {feedback ? <div className="panel cf-review-round">
      <div className="cf-score" role="status"><Check size={21}/><strong>{number.format(feedback.points)} / 20</strong><span>Punkte</span></div>
      <FlagComparison flag={flag} reference={feedback.reference} guesses={[{label: 'Deine Farbe', hex: feedback.guess}]}/>
      <button className="button" onClick={onNext} disabled={busy || offline}>
        {position + 1 === total ? 'Spiel abschließen' : 'Nächste Flagge'}
      </button>
    </div> : <>
      <div className="cf-stage"><ColorFlagImage flag={flag} hex={hex} label={'Bearbeitete Flagge von ' + flag.name} onReady={setReady}/></div>
      <div className="panel cf-picker">
        <div className="cf-picker-heading"><h2>Farbe einstellen</h2><output aria-label="Gewählte Farbe">
          <span className="cf-swatch" style={{backgroundColor: hex}}/>{hex}
        </output></div>
        <ColorPicker hsv={hsv} onChange={change} disabled={busy || !ready}/>
        <button className="button" onClick={() => onConfirm(hex)} disabled={busy || offline || !ready}>Farbe bestätigen</button>
      </div>
    </>}
    {offline && <p className="cf-status">Sobald du wieder online bist, kannst du fortfahren.</p>}
    {opponent && <p className="cf-status">{opponent.nickname} · {opponent.progress} / {total} Flaggen bestätigt</p>}
  </section>;
}

function ReviewTurn({turn, players}: {turn: ColorTurn; players: ColorDuelResult['players']}) {
  const flag = getColorFlag(turn.id);
  const [open, setOpen] = useState(false);
  const ordered = players.map(player => ({player, ...turn.answers.find(answer => answer.playerId === player.id)!}));
  const difference = ordered.length === 2 ? ordered[0].points - ordered[1].points : 0;
  const winner = ordered.length === 2
    ? difference === 0 ? 'Gleichauf' : (difference > 0 ? ordered[0].player.nickname : ordered[1].player.nickname) + ' näher dran'
    : null;
  return <details className="review-item cf-review-turn" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>
      <img src={flag.asset} alt="" loading="lazy"/>
      <span><strong>{flag.name}</strong>{winner && <small>{winner}</small>}</span>
      <b>{ordered.map(a => number.format(a.points)).join(' : ')}<small> / 20</small></b><ChevronDown size={17}/>
    </summary>
    {open && <FlagComparison flag={flag} reference={ordered[0].reference}
      guesses={ordered.map(a => ({label: a.player.nickname, hex: a.guess, points: a.points}))}/>}
  </details>;
}

export function ColorFlagResults({turns, players, onAgain, onBack, setup, disabled = false}: ColorDuelResult & {
  onAgain: () => void; onBack: () => void; setup?: ReactNode; disabled?: boolean;
}) {
  const winner = players.length === 2 && players[0].total !== players[1].total
    ? [...players].sort((a, b) => b.total - a.total)[0] : null;
  return <section className="cf-results">
    <div className="result-hero">
      <span className="result-medal"><Trophy size={38}/></span>
      <span className="eyebrow">COLOR THE FLAG</span>
      <h1>{players.length === 1 ? 'Dein Farbergebnis' : winner ? winner.nickname + ' gewinnt' : 'Unentschieden'}</h1>
      <p>{turns.length} gespielte Flaggen</p>
    </div>
    <div className="panel cf-totals">{players.map(player => <div key={player.id}>
      <h2>{player.nickname}</h2><strong>{totalNumber.format(player.total)} <small>/ 100</small></strong>
      <span>Ø {totalNumber.format(player.average)} / 20 pro Flagge</span>
    </div>)}</div>
    {setup}
    <div className="result-actions">
      <button className="button" onClick={onAgain} disabled={disabled}><RotateCcw size={19}/>{players.length === 1 ? 'Neue Runde' : 'Revanche'}</button>
      <button className="button secondary" onClick={onBack}>Zur Modusauswahl</button>
    </div>
    <h2>Flaggen im Vergleich</h2>
    {turns.map(turn => <ReviewTurn key={turn.id} turn={turn} players={players}/>)}
  </section>;
}
