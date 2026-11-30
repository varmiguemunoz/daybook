import { useNavigate } from 'react-router-dom';
import { EMPTY_FILTER, type TaskFilter } from '@/modules/views/lib/view-model';
import { useTaskUi } from '../states/task-ui-store';

export function useShowTasks() {
  const navigate = useNavigate();
  const setView = useTaskUi(state => state.setView);

  return (filter: Partial<TaskFilter>) => {
    setView('tasks', { query: '', filter: { ...EMPTY_FILTER, ...filter } });
    navigate('/tasks', { viewTransition: true });
  };
}
