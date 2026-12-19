import { useMemo } from 'react';
import { useStories } from '../context/StoriesContext';
import { useUserData } from '../context/UserDataContext';
import { useCareerPath } from '../context/CareerPathContext';
import { buildAgendaPaths } from '../utils/agendaPath';
import { toLocalDay } from '../utils/localDate';

const EMPTY = { current: null, archive: [], pages: [] };

// Agenda path view model for the screens. `today` is read on every render so
// the current month rolls over on the next render after local midnight.
export function useAgendaPaths({ canOpen } = {}) {
  const { agendaPaths, stories } = useStories();
  const { readCountsByStory, history } = useUserData();
  const { enabled, careerEvents } = useCareerPath();
  const today = toLocalDay(new Date());

  const readIds = useMemo(() => new Set([
    ...Object.entries(readCountsByStory || {})
      .filter(([, count]) => Number(count) > 0)
      .map(([id]) => String(id)),
    ...(history || []).map((item) => String(typeof item === 'object' ? item?.story_id ?? item?.id ?? '' : item)).filter(Boolean),
  ]), [readCountsByStory, history]);

  return useMemo(() => {
    if (!enabled) return EMPTY;
    return buildAgendaPaths({
      paths: agendaPaths,
      stories,
      readIds,
      careerEvents,
      canOpen,
      today,
    });
  }, [enabled, agendaPaths, stories, readIds, careerEvents, canOpen, today]);
}

export default useAgendaPaths;
