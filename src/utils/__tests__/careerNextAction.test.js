import { buildCareerViewModel } from '../careerProgress';
import { CAREER_SCENARIOS } from '../../fixtures/careerScenarios';
import { toLocalDay } from '../localDate';

const localDateAt = (daysAgo, hour = 10) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const eventsForCommonCurious = ({ todayActivity }) => {
  const firstDay = localDateAt(todayActivity ? 1 : 2, 9);
  const secondDay = todayActivity ? new Date() : localDateAt(1, 9);
  const secondDayAt = (hour) => {
    const date = new Date(secondDay);
    date.setHours(hour, 0, 0, 0);
    return date;
  };
  const event = (eventId, creditType, storyId, categoryId, occurredAt) => ({
    eventId,
    creditType,
    storyId,
    categoryId,
    occurredAt: occurredAt.toISOString(),
    localDay: toLocalDay(occurredAt),
  });

  return [
    event('h1', 'H', '1', 1, firstDay),
    event('h2', 'H', '2', 2, firstDay),
    event('d1', 'D', '1', 1, secondDayAt(10)),
    event('h3', 'H', '3', 2, todayActivity ? new Date() : secondDayAt(11)),
  ];
};

describe('career next action', () => {
  it('prioritizes an application requirement', () => {
    const viewModel = buildCareerViewModel(CAREER_SCENARIOS.oneRequirementMissing);
    expect(viewModel.nextAction).toMatchObject({
      type: 'advance',
      targetNodeId: 'exploration_route_seeker',
      missingRequirement: 'applications',
    });
  });

  it('returns path_complete for an earned capstone', () => {
    const viewModel = buildCareerViewModel(CAREER_SCENARIOS.completedPath);
    expect(viewModel.nextAction.type).toBe('path_complete');
    expect(viewModel.completedPathIds).toEqual(['exploration']);
  });

  it('returns today_complete for the common rank when today is its only missing active day', () => {
    const viewModel = buildCareerViewModel({
      events: eventsForCommonCurious({ todayActivity: true }),
      earnedNodes: ['common_first_light'],
    });

    expect(viewModel.nextNode.hasMeaningfulActivityToday).toBe(true);
    expect(viewModel.nextAction).toMatchObject({
      type: 'today_complete',
      targetNodeId: 'common_curious',
      missingRequirement: 'activeDays',
    });
  });

  it('returns advance when the common rank has no activity today', () => {
    const viewModel = buildCareerViewModel({
      events: eventsForCommonCurious({ todayActivity: false }),
      earnedNodes: ['common_first_light'],
    });

    expect(viewModel.nextNode.hasMeaningfulActivityToday).toBe(false);
    expect(viewModel.nextAction).toMatchObject({ type: 'advance', missingRequirement: 'activeDays' });
  });
});
