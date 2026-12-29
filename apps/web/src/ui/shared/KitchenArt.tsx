import { useT } from '../../state/SessionProvider';
import { Logo } from './Icon';
import type { ReactNode } from 'react';

export function ParmesanBadge() {
  return (
    <svg className="parmesan" aria-hidden="true" viewBox="0 0 64 56">
      <path fill="#f3cf75" d="M2 14 39 3 62 18 61 43 26 54 2 39Z" />
      <path fill="#ffeab0" d="M2 14 39 3 62 18 26 29Z" />
      <path fill="#cb8c37" d="M26 29 62 18 61 43 26 54Z" />
      <g fill="#855022">
        <circle cx="42" cy="36" r="4" />
        <circle cx="53" cy="40" r="2" />
      </g>
    </svg>
  );
}

export function PastaArt({ id = 'pasta-penne' }: { id?: string }) {
  const ribbon = id === 'pasta-tagliatelle';
  const strand = id === 'pasta-spaghetti';
  const paths = ribbon
    ? ['M6 38C23 15 34 73 70 52C94 37 61 10 40 22C13 39 68 58 57 20C48 -6 21 17 35 33Q52 53 24 61']
    : strand
      ? ['M6 42C32 9 49 55 82 14Q90 5 96 10', 'M9 55C35 25 57 67 86 23']
      : null;
  return (
    <svg className="pasta-art" viewBox="0 0 100 70" aria-hidden="true">
      {id === 'pasta-gluten-free' ? (
        <g transform="rotate(-22 50 35)" stroke="#936339" strokeWidth="1.6" strokeLinejoin="round">
          {[0, 1, 2, 3, 4].map((n) => (
            <g key={n} transform={`translate(${n * 16} 0)`}>
              <path fill="#cd914a" d="M7 25Q13 13 27 25L12 49Q8 54 4 46Z" />
              <path
                fill="#ffdb8d"
                d="M7 25Q25 37 33 25Q33 40 14 49Q1 55 4 43Q12 48 20 38Q13 38 7 25Z"
              />
              <path fill="none" stroke="#fff1ba" d="M9 46Q19 45 26 36" />
            </g>
          ))}
        </g>
      ) : paths ? (
        paths.map((d) => (
          <g key={d} fill="none" strokeLinejoin="round">
            <path d={d} stroke="#996339" strokeWidth={ribbon ? 13 : 8} />
            <path d={d} stroke="#edcd89" strokeWidth={ribbon ? 11 : 6} />
            <path d={d} stroke="#ffe8b5" strokeWidth="2" />
          </g>
        ))
      ) : (
        <g transform="rotate(-16 50 35)" stroke="#936339" strokeWidth="1.5">
          <path
            fill={id === 'pasta-complete' ? '#ad8861' : '#efcf91'}
            d="M5 46Q3 25 15 22H94Q95 37 84 47Z"
          />
          <path d="M8 31H82M7 39H80M15 25H86M9 43H78" opacity=".7" />
          <ellipse
            cx="88"
            cy="34.5"
            rx="5"
            ry="13"
            transform="rotate(19 88 35)"
            fill="#865c36"
            stroke="#ffdfa1"
            strokeWidth="3"
          />
        </g>
      )}
    </svg>
  );
}

export function PennePanel({ onClick, children }: { onClick: () => void; children?: ReactNode }) {
  const t = useT();
  return (
    <button type="button" className="penne-panel" onClick={onClick}>
      <span>
        {children ?? t('menu.composeTile')}
        {!children ? <span aria-hidden="true"> →</span> : null}
      </span>
      <PastaArt />
    </button>
  );
}

export function Garnish() {
  return (
    <span className="garnish" aria-hidden="true">
      <ParmesanBadge />
      <PastaArt id="pasta-tagliatelle" />
      <PastaArt />
      <Logo />
    </span>
  );
}
