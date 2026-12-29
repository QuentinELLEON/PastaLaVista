import { useState } from 'react';
import { useSession } from '../../state/SessionProvider';

type Pose = 'welcome' | 'help' | 'guide' | 'empty' | 'error' | 'done';
export function PinoAssistant({ pose }: { pose: Pose }) {
  const { visual } = useSession();
  if (!visual.pino) return null;
  const cheer = pose === 'done';
  const sad = pose === 'error' || pose === 'empty';
  return (
    <svg viewBox="0 0 100 104" className={'pino pino--' + pose} aria-hidden="true">
      <g stroke="#593319" strokeWidth="3" strokeLinecap="round" fill="none">
        {cheer ? (
          <g className="pino-confetti" strokeWidth="4">
            <path stroke="#b94b38" d="M7 11l4 4m78 61 4-6M83 11l5-6" />
            <path stroke="#589554" d="M3 52h5m85-32 4 2M18 84l-6-4" />
          </g>
        ) : null}
        {pose === 'help' ? <path d="M80 29c0-11 17-11 13-1-2 4-7 4-7 10m0 7h.2" /> : null}
        {pose === 'guide' ? <path stroke="#508041" d="M80 42l14 8-8 12" /> : null}
        {pose === 'error' ? <path d="M34 42l9 1m9 0 8-4M83 24l2 13m1 6h.1" /> : null}
        <path d={cheer ? 'M34 65Q10 59 9 27' : 'M34 62Q19 50 12 74'} />
        <path
          d={
            pose === 'guide' || pose === 'help'
              ? 'M64 60Q76 58 94 50'
              : sad
                ? 'M64 58Q91 61 85 81'
                : 'M64 60Q88 58 86 31'
          }
        />
        <path d="M37 82v12l-9 2m30-13 3 12 8 1" />
        <path fill="#ffda79" d="M25 35Q43 10 69 20L73 76Q50 94 28 84Z" />
        <path d="M32 40l2 39m30-49 3 44M40 70l1 11m18-14 1 11" stroke="#dc973a" />
        <ellipse cx="47" cy="27" rx="23" ry="7" transform="rotate(-18 47 27)" fill="#b46b2b" />
        <path fill="#56854e" d="M45 24Q41 3 76 3Q67 26 45 24Q18 23 22 5Q42 3 45 24Z" />
        {cheer ? (
          <path d="M35 48q4-8 9 0m8-1q4-8 9 0" />
        ) : (
          <g fill="#302216">
            {pose === 'welcome' ? (
              <path d="M35 47q4-5 9 0" fill="none" />
            ) : (
              <ellipse cx={pose === 'guide' ? 43 : 40} cy={sad ? 52 : 46} rx="2" ry="4" />
            )}
            <ellipse cx={pose === 'guide' ? 59 : 56} cy={sad ? 51 : 45} rx="2" ry="4" />
          </g>
        )}
        <path stroke="#cee5a6" strokeWidth="1.6" d="M30 11l13 11M52 20 67 9m-8 6v-5" />
        <path fill="#562b1f" d="M49 59Q42 51 34 61Q41 65 49 59Q57 64 64 59Q56 51 49 59Z" />
        <path d={sad ? 'M46 69q4-5 9 0' : 'M46 67q4 5 9-1'} />
        {pose === 'empty' ? <ellipse cx="49" cy="93" rx="36" ry="7" fill="#fff8e9" /> : null}
      </g>
    </svg>
  );
}

export function VisualPreferences() {
  const { t, visual, setVisual } = useSession();
  const [open, setOpen] = useState(false);
  return (
    <details
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      className="visual-settings"
      data-sense-ignore
    >
      <summary aria-label={t('recipe.display')} title={t('recipe.display')}>
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M2 7h6m6 0h8M2 17h10m6 0h4" />
          <circle cx="11" cy="7" r="3" />
          <circle cx="15" cy="17" r="3" />
        </svg>
      </summary>
      {open ? (
        <div>
          <strong>{t('recipe.display')}</strong>
          {(['pino', 'motion'] as const).map((key) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={visual[key]}
                onChange={() => setVisual({ ...visual, [key]: !visual[key] })}
              />
              {t(key === 'pino' ? 'recipe.pino' : 'recipe.motion')}
            </label>
          ))}
          <button
            type="button"
            onClick={(event) => {
              const panel = event.currentTarget.closest('details');
              if (panel) {
                panel.open = false;
                panel.querySelector('summary')?.focus();
              }
            }}
          >
            {t('common.close')}
          </button>
        </div>
      ) : null}
    </details>
  );
}
