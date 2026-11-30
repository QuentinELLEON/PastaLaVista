import type { DietaryIssue } from '../../domain/catalog/dietary';
import { useT } from '../../state/SessionProvider';

export function DietaryNotice({ issue }: { issue: DietaryIssue | null }) {
  const t = useT();
  return issue ? (
    <span className="diet-notice">
      <span aria-hidden="true">⚠</span> {t(`diet.issue.${issue}`)}
    </span>
  ) : null;
}
