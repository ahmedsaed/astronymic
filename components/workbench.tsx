'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { ALPHABET, decode, encode, LIMIT, type Symbol } from '../lib/astronymic';
import { plot } from '../lib/plot';
import { makeShareUrl, readShareQuery, SHARE_TEXT_LIMIT, type ShareState } from '../lib/share';
import { SHARE_PATH } from '../lib/share-paths';
import { Chart, GlyphTile, Sky } from './chart';
import { ShareLink } from './share-link';

const EXAMPLES = ['STAR', 'ORION', 'HELLO SKY'];

function Sigil({ size = 32 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="12.3" stroke="currentColor" opacity=".45" />
    <path d="M16 2c2 8 6 12 14 14-8 2-12 6-14 14C14 22 10 18 2 16 10 14 14 10 16 2Z" stroke="currentColor" />
    <circle cx="16" cy="16" r="2" fill="currentColor" />
  </svg>;
}

function DownloadIcon() {
  return <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v8m-3-3 3 3 3-3M3 11v3h10v-3" /></svg>;
}

function LinkIcon() {
  return <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="m6 10 4-4m-5 2 2-2m2 4-2 2m2-8 1.1-1.1a2.1 2.1 0 0 1 3 3L12 7M4 9l-1.1 1.1a2.1 2.1 0 0 0 3 3L7 12" /></svg>;
}

const currentSearch = () => window.location.search;
function subscribeToHistory(callback: () => void) {
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

export function Workbench({ initialSearch = '' }: { initialSearch?: string }) {
  const search = useSyncExternalStore(subscribeToHistory, currentSearch, () => initialSearch);
  return <Studio key={search} initial={readShareQuery(search)} />;
}

function Studio({ initial }: { initial: ShareState }) {
  const [mode, setMode] = useState(initial.mode);
  const [text, setText] = useState(initial.text);
  const [reading, setReading] = useState(initial.glyphs);
  const [layout, setLayout] = useState(initial.layout);
  const [branching, setBranching] = useState(initial.branching);
  const [trace, setTrace] = useState(initial.trace);
  const [copyStatus, setCopyStatus] = useState('');
  const [shareBase, setShareBase] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);
  const encoded = encode(text);
  const isWrite = mode === 'write';
  const symbols = isWrite ? encoded.symbols : reading;
  const letters = symbols.filter(symbol => symbol !== ' ').length;
  const words = decode(symbols).split(' ').filter(Boolean).length;
  const ready = letters > 0;
  const provisional = symbols.includes('J');
  const chart = plot(symbols, layout, isWrite ? branching : 0);
  const study = layout === 'study';
  const shareUrl = ready && shareBase ? makeShareUrl(shareBase, { mode, text, glyphs: reading, layout, branching, trace }) : '';

  function addSymbol(symbol: Symbol) {
    setCopyStatus('');
    setReading(previous => {
      if (previous.filter(item => item !== ' ').length >= LIMIT) return previous;
      if (symbol === ' ' && (!previous.length || previous.at(-1) === ' ')) return previous;
      return [...previous, symbol];
    });
  }

  async function copyReading() {
    try {
      await navigator.clipboard.writeText(decode(reading));
      setCopyStatus('Copied to clipboard.');
    } catch {
      setCopyStatus('Clipboard unavailable. You can select and copy the text.');
    }
  }

  function downloadSvg() {
    if (!svgRef.current) return;
    const svg = svgRef.current.cloneNode(true) as SVGSVGElement;
    svg.removeAttribute('class');
    svg.removeAttribute('style');
    svg.setAttribute('width', String(chart.width));
    svg.setAttribute('height', String(chart.height));
    const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    background.setAttribute('width', '100%');
    background.setAttribute('height', '100%');
    background.setAttribute('fill', '#101a25');
    svg.prepend(background);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `astronymic-${decode(symbols).toLowerCase().replaceAll(' ', '-')}.svg`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <header className="site-header">
      <div className="shell masthead">
        <div className="brand"><Sigil /><span>Astronymic <small>Constellation writing studio</small></span></div>
        <a className="header-link mono" href="#alphabet">Alphabet <span aria-hidden="true">↘</span></a>
      </div>
    </header>
    <main className="shell">
      <div className="intro">
        <p className="eyebrow mono"><span /> The night alphabet</p>
        <h1>Write in the <em>stars.</em></h1>
        <p>Turn a name or a few words into a constellation, or read one back a glyph at a time.</p>
      </div>

      <div className="workbench">
        <section className="controls" aria-label="Translator controls">
          <div className="switch mode-switch" role="group" aria-label="Translator direction">
            <button aria-pressed={isWrite} onClick={() => setMode('write')}><span aria-hidden="true">✦</span> Write</button>
            <button aria-pressed={!isWrite} onClick={() => setMode('read')}><span aria-hidden="true">◇</span> Read</button>
          </div>
          {isWrite ? <>
            <label htmlFor="message" className="field-title">Your words</label>
            <p className="hint" id="input-help">A–Z and spaces. Try a name or a short phrase.</p>
            <textarea id="message" value={text} onChange={event => setText(event.target.value)} placeholder="e.g. A little light" rows={3} spellCheck={false} maxLength={SHARE_TEXT_LIMIT} aria-describedby="input-help write-notes" />
            <div className="input-meta"><span className="mono">{letters} / {LIMIT} letters</span><button className="quiet" onClick={() => setText('')} disabled={!text}>Clear</button></div>
            <div className="examples"><span className="mono">Try</span>{EXAMPLES.map(example => <button key={example} className="chip" onClick={() => setText(example)}>{example}</button>)}</div>
            <p className="notice" id="write-notes" role="status">
              {encoded.omitted.length > 0 && <>Not plotted: {encoded.omitted.slice(0, 8).join(' ')}{encoded.omitted.length > 8 ? ' …' : ''}. </>}
              {encoded.truncated && <>Showing only the first {LIMIT} letters.</>}
            </p>
            <div className="branch-control">
              <div className="branch-heading"><label htmlFor="branching">Branching</label><span className="mono">{chart.junctions ? `${chart.junctions} ${chart.junctions === 1 ? 'fork' : 'forks'}` : 'No forks'}</span></div>
              <input id="branching" type="range" min="0" max="100" step="5" value={branching} disabled={study} aria-describedby="branch-help" aria-valuetext={`${branching}% branching`} onChange={event => setBranching(event.currentTarget.valueAsNumber)} />
              <p id="branch-help">{study ? 'Study stays flat and unbranched.' : 'At a fork, read clockwise from the incoming line.'}</p>
            </div>
          </> : <>
            <h2 className="field-title">Read a chart</h2>
            <p className="hint">Start at a circled star. At a fork, turn clockwise from the line you came in on. Pick matching shapes from <a href="#alphabet">the alphabet</a> below.</p>
            <output className={`reading ${ready ? '' : 'is-empty'}`} aria-label="Decoded text" aria-live="polite">{decode(reading) || 'Your text appears here'}</output>
            <div className="read-actions">
              <button className="chip" disabled={!ready || letters >= LIMIT || reading.at(-1) === ' '} onClick={() => addSymbol(' ')}>Space</button>
              <button className="chip" disabled={!ready} onClick={() => { setReading(previous => previous.slice(0, -1)); setCopyStatus(''); }}>Undo</button>
              <button className="quiet" onClick={() => { setReading([]); setCopyStatus(''); }} disabled={!ready}>Clear</button>
            </div>
            <div className="input-meta"><span className="mono">{letters} / {LIMIT} letters</span><button className="quiet" onClick={copyReading} disabled={!ready}>Copy text</button></div>
            <p className="notice" role="status">{copyStatus}</p>
          </>}
          <p className="layout-note"><span className="start-dot" aria-hidden="true" /> The ring marks the start of each word.</p>
        </section>

        <section className="plate" aria-label="Star chart">
          <div className="plate-top">
            <p className="plate-label mono"><span aria-hidden="true">✧</span> Star chart</p>
            <div className="switch view-switch" role="group" aria-label="Chart layout">
              <button aria-pressed={layout === 'constellation'} onClick={() => setLayout('constellation')}>Constellation</button>
              <button aria-pressed={layout === 'spiral'} onClick={() => setLayout('spiral')}>Spiral</button>
              <button aria-pressed={layout === 'study'} onClick={() => setLayout('study')}>Study</button>
            </div>
          </div>
          <div className="sky-area">
            <Sky />
            <div className="sky-scale mono" aria-hidden="true"><span>✧</span><span>+</span><span>✧</span></div>
            {ready ? <div className={`sky-scroll${chart.width > 490 ? ' is-wide' : ''}`} tabIndex={chart.width > 490 ? 0 : undefined} aria-label={chart.width > 490 ? 'Scrollable chart' : undefined}>
              <Chart chart={chart} trace={trace} name={isWrite || trace ? `Astronymic chart for ${decode(symbols)}` : 'Astronymic chart for the selected glyphs'} svgRef={svgRef} />
            </div> : <div className="empty"><Sigil size={40} /><p>{isWrite ? 'Your sky is empty.' : 'No glyphs selected yet.'}</p><span>{isWrite ? 'Type a few letters to plot your first stars.' : 'Pick a shape from the alphabet to begin.'}</span></div>}
            <p className="sky-footer mono">{letters} {letters === 1 ? 'letter' : 'letters'} <i /> {words} {words === 1 ? 'word' : 'words'}</p>
          </div>
          <div className="plate-bottom">
            <label className="trace"><input type="checkbox" checked={trace} onChange={event => setTrace(event.target.checked)} /> Trace letters</label>
            <div className="chart-actions">
              <button className="export" onClick={() => setShareBase(new URL(SHARE_PATH, window.location.origin).href)} aria-haspopup="dialog" aria-controls={shareUrl ? 'share-dialog' : undefined} disabled={!ready}><LinkIcon /> Share</button>
              <button className="export" onClick={downloadSvg} disabled={!ready}><DownloadIcon /> Download SVG</button>
            </div>
          </div>
          {shareUrl && <ShareLink url={shareUrl} onClose={() => setShareBase('')} />}
        </section>
      </div>

      <section className="alphabet" id="alphabet" aria-labelledby="alphabet-title">
        <header className="alphabet-header">
          <div><p className="eyebrow mono"><span /> Field reference</p><h2 id="alphabet-title">The alphabet</h2></div>
          <p>{isWrite ? 'Each span is one letter. Switch to Read to select these glyphs.' : 'Select each glyph in reading order. Use Space between words.'}</p>
        </header>
        <ul className="glyph-grid">
          {ALPHABET.map(({ letter, description, provisional }) => <li key={letter}>
            {isWrite ? <div className="glyph-tile" title={description} aria-label={`${letter}: ${description}`}>
              <GlyphTile letter={letter} /><span>{letter}{provisional && <sup>*</sup>}</span>
            </div> : <button className="glyph-tile" type="button" title={description} aria-label={`Add ${letter}: ${description}`} disabled={letters >= LIMIT} onClick={() => addSymbol(letter)}>
              <GlyphTile letter={letter} /><span>{letter}{provisional && <sup>*</sup>}</span>
            </button>}
          </li>)}
        </ul>
        <p className={`alphabet-note${provisional ? ' is-relevant' : ''}`}><span>*</span> J uses a dipped line here. The source chart doesn’t clearly distinguish it from I.</p>
      </section>
    </main>
    <footer className="site-footer"><div className="shell footer-inner"><p><span aria-hidden="true">✧</span> An unofficial interpretation of <a href="https://www.instagram.com/the_alchemy_book/">The Alchemy Book</a>’s Astronymic script.</p><p>Not a map of the real sky</p></div></footer>
  </>;
}
