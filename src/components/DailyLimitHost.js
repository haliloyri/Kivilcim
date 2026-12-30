import React, { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
import AdOrPremiumSheet from './AdOrPremiumSheet';

let open = null;

/** Tells the reader today's free stories are used up. Every screen uses this one window. */
export const showDailyLimit = (source, storyId = null) => open?.({ source, storyId });

/** Mounted once at the app root, outside the navigator. */
const DailyLimitHost = ({ navigationRef }) => {
  const { lang } = useTheme();
  const [request, setRequest] = useState(null); // { source, storyId } while open

  useEffect(() => {
    open = (next) => {
      trackEvent(ANALYTICS_EVENTS.FREE_LIMIT_TO_PAYWALL, { ...next, lang });
      setRequest(next);
    };
    return () => { open = null; };
  }, [lang]);

  const close = (choice) => {
    trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: request?.source, choice });
    setRequest(null);
  };

  return (
    <AdOrPremiumSheet
      visible={Boolean(request)}
      onClose={() => close('dismiss')}
      onGoPremium={() => {
        close('premium');
        navigationRef.current?.navigate('Paywall', { reason: 'free_limit_reached', source: request?.source });
      }}
      lang={lang}
    />
  );
};

export default DailyLimitHost;
