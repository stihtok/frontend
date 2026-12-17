import { useState, useEffect } from 'react';
import './Learn.css';

export const modes = ['Полный текст', 'Пропуски слов', 'Первые буквы', 'Начала строк', 'По памяти'];
export function LearnIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3 5h18M3 12h6m4 0h8M3 19h4m4 0h2m4 0h1" /></svg>;
}

export function LearnControls({ mode, onChange }) {
  return <div className="learn-controls">
    <button type="button" className="learn-action learn-mode" onClick={() => onChange((mode + 1) % modes.length)} aria-label={`Сменить режим: ${modes[mode]}`}>
      <LearnIcon /><span key={mode} className="learn-mode-label">{modes[mode]}</span>
    </button>
  </div>;
}

// Keep the original characters in the flow so masking never changes line widths.
export function LearnBody({ body, mode }) {
  const [revealed, setRevealed] = useState({});
  useEffect(() => { setRevealed({}); }, [mode, body]);
  const reveal = key => setRevealed(previous => ({ ...previous, [`${mode}:${key}`]: true }));
  const isRevealed = key => revealed[`${mode}:${key}`];
  const activate = (event, key) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      reveal(key);
    }
  };
  let wordIndex = 0;
  return body.split('\n').map((line, lineIndex) => {
    let lineWord = 0;
    const lineKey = `line-${lineIndex}`;
    const lineHidden = mode >= 3 && line.trim() && !isRevealed(lineKey);
    return <span key={lineIndex}>
      {lineIndex > 0 && '\n'}
      <span className={lineHidden ? 'learn-line' : undefined}
        role={lineHidden ? 'button' : undefined} tabIndex={lineHidden ? 0 : undefined}
        aria-label={lineHidden ? `Открыть строку ${lineIndex + 1}` : undefined}
        onClick={lineHidden ? () => reveal(lineKey) : undefined}
        onKeyDown={lineHidden ? event => activate(event, lineKey) : undefined}>
        {line.split(/([\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*)/u).map((token, index) => {
          const isWord = /\p{L}/u.test(token);
          const ordinal = isWord ? ++lineWord : lineWord;
          if (isWord) wordIndex++;
          const key = `${lineIndex}-${index}`;
          let keep = token.length;
          if (mode === 1 && isWord && wordIndex % 3 === 2) keep = 0;
          if (mode === 2 && isWord) keep = 1;
          if (mode === 3 && (ordinal > 1 || !isWord)) keep = 0;
          if (mode === 4) keep = 0;
          if (isRevealed(key) || (mode >= 3 && isRevealed(lineKey))) keep = token.length;
          const hidden = keep < token.length && token.trim();
          const wordHint = hidden && mode < 3;
          return <span key={index} className={`learn-token${wordHint ? ' learn-word' : ''}`}
            role={wordHint ? 'button' : undefined} tabIndex={wordHint ? 0 : undefined}
            aria-label={wordHint ? 'Открыть слово' : undefined}
            onClick={wordHint ? () => reveal(key) : undefined}
            onKeyDown={wordHint ? event => activate(event, key) : undefined}>
            <span className={`learn-ink${keep === 0 ? ' learn-ink-hidden' : ''}`} aria-hidden={keep === 0 || undefined}>{token.slice(0, 1)}</span>
            <span className={`learn-ink${keep < token.length ? ' learn-ink-hidden' : ''}`} aria-hidden={keep < token.length || undefined}>{token.slice(1)}</span>
            <span className={`learn-underline${hidden || (mode === 4 && lineHidden && token.length > 0) ? ' learn-underline-visible' : ''}`} aria-hidden="true" />
          </span>;
        })}
      </span>
    </span>;
  });
}
