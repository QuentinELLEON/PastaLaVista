import type { ComposeStep } from '@pastalavista/shared';
import { PinoAssistant } from './PinoAssistant';
import { useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import { useT } from '../../state/SessionProvider';

export function SpaghettiProgress({
  steps,
  index,
  label,
  select,
}: {
  steps: readonly ComposeStep[];
  index: number;
  label: string;
  select?: (step: ComposeStep) => void;
}) {
  const t = useT();
  const guided = useUiConfig().profile === 'guided';
  return (
    <nav className="spaghetti" aria-label={label}>
      <p aria-live="polite">
        {guided ? <PinoAssistant pose="guide" /> : null}
        {label}
      </p>
      <ol>
        {steps.map((step, i) => {
          const content = (
            <>
              <span className="noodle-dot" aria-hidden="true">
                {i < index ? (
                  '✓'
                ) : i === index ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M7 3v6q0 6 10 0V3M12 3v19" />
                  </svg>
                ) : null}
              </span>
              {t(`compose.step.${step}`)}
            </>
          );
          return (
            <li
              key={step}
              data-done={i < index}
              aria-current={!select && i === index ? 'step' : undefined}
            >
              {select ? (
                <button
                  type="button"
                  className="rail-item"
                  aria-current={i === index ? 'step' : undefined}
                  data-sense-back={i < index ? 'rail' : undefined}
                  onClick={() => select(step)}
                >
                  {content}
                </button>
              ) : (
                <span>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
