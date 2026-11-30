import { LabelChip } from '@/modules/core/components/vocab';
import { useLabelMap } from '../services/queries';

/** Labels a task points at; ids of deleted labels are skipped until the task refreshes. */
export function TaskLabelChips({ ids }: { ids: string[] }) {
  const labels = useLabelMap();
  return ids.map(id => labels.get(id)).map(label => label && <LabelChip key={label.id} label={label} />);
}
