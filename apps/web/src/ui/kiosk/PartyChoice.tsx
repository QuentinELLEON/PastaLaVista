import { useId, useState } from 'react';
import { useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { useT } from '../../state/SessionProvider';
import { Button } from '../shared/Button';
import { Icon } from '../shared/Icon';

export function PartyChoice() {
  const t = useT();
  const { context, setPartyChoice } = useAdaptation();
  const [open, setOpen] = useState(false);
  const optionsId = useId();
  const party = context.user.party;
  const chosen = party.source === 'explicit' ? party.value : null;
  const question = t('presence.question');

  return (
    <div className="k-stack k-party-choice">
      <Button block aria-expanded={open} aria-controls={optionsId} onClick={() => setOpen(!open)}>
        {question}
      </Button>
      <div id={optionsId} hidden={!open}>
        <div className="k-grid" role="group" aria-label={question}>
          {(['alone', 'accompanied'] as const).map((value) => (
            <Button
              key={value}
              variant={chosen === value ? 'success' : 'secondary'}
              aria-pressed={chosen === value}
              onClick={() => setPartyChoice(value)}
            >
              {chosen === value ? <Icon name="check" /> : null}
              {t(`presence.${value}`)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
