jest.mock('../AdOrPremiumSheet', () => 'AdOrPremiumSheet');
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ lang: 'tr' }) }));
jest.mock('../../utils/analytics', () => ({ ANALYTICS_EVENTS: {}, trackEvent: jest.fn() }));

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import DailyLimitHost, { showDailyLimit } from '../DailyLimitHost';

test('the limit window opens first and leads to the plans only on request', () => {
  const navigate = jest.fn();
  let tree;
  act(() => { tree = TestRenderer.create(<DailyLimitHost navigationRef={{ current: { navigate } }} />); });
  const sheet = () => tree.root.findByType('AdOrPremiumSheet').props;
  expect(sheet().visible).toBe(false);

  act(() => showDailyLimit('library_locked', '7'));
  expect(sheet().visible).toBe(true);
  act(() => sheet().onClose());
  expect(sheet().visible).toBe(false);
  expect(navigate).not.toHaveBeenCalled();

  act(() => showDailyLimit('library_locked', '7'));
  act(() => sheet().onGoPremium());
  expect(sheet().visible).toBe(false);
  expect(navigate).toHaveBeenCalledWith('Paywall', { reason: 'free_limit_reached', source: 'library_locked' });
});
