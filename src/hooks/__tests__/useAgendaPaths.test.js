import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import useAgendaPaths from '../useAgendaPaths';
import { toLocalDay } from '../../utils/localDate';

let mockStories;
let mockUserData;
let mockCareer;

jest.mock('../../context/StoriesContext', () => ({ useStories: () => mockStories }));
jest.mock('../../context/UserDataContext', () => ({ useUserData: () => mockUserData }));
jest.mock('../../context/CareerPathContext', () => ({ useCareerPath: () => mockCareer }));

const month = toLocalDay(new Date()).slice(0, 7);

beforeEach(() => {
  mockStories = {
    stories: [{ story_id: 1 }, { story_id: 2 }, { story_id: 3 }],
    agendaPaths: [{ id: 'p1', publishMonth: month, title: 'Tema', idea: 'Fikir', storyIds: ['1', '2', '3'] }],
  };
  mockUserData = { readCountsByStory: { 1: 2, 2: 0 }, history: [] };
  mockCareer = { enabled: true, careerEvents: [] };
});

const run = () => {
  let result;
  const Probe = () => {
    result = useAgendaPaths();
    return null;
  };
  let tree;
  act(() => {
    tree = TestRenderer.create(<Probe />);
  });
  act(() => tree.unmount());
  return result;
};

test('returns an empty view model when career is disabled', () => {
  mockCareer = { enabled: false, careerEvents: [] };
  expect(run()).toEqual({ current: null, archive: [], pages: [] });
});

test('counts stories with a read count above zero toward the current path', () => {
  const { current } = run();
  expect(current.id).toBe('p1');
  expect(current.readCount).toBe(1);
  expect(current.total).toBe(3);
});
