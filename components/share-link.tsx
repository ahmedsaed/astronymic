'use client';

import { useRef, useState } from 'react';

export function ShareLink({ url }: { url: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<{ url: string; message: string }>();

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setResult({ url, message: 'Link copied.' });
    } catch {
      input.current?.focus();
      input.current?.select();
      setResult({ url, message: 'Copy the selected link manually.' });
    }
  }

  return <div className="share-panel" id="share-panel">
    <label htmlFor="share-link">Link to this drawing</label>
    <div className="share-row">
      <input id="share-link" ref={input} value={url} readOnly spellCheck={false} aria-describedby="share-help" onFocus={event => event.currentTarget.select()} />
      <button className="export" onClick={copyLink}>Copy link</button>
    </div>
    <p id="share-help">The link contains your text or glyphs. Only share what you want others to see.</p>
    <p role="status" className="notice">{result?.url === url ? result.message : ''}</p>
  </div>;
}
