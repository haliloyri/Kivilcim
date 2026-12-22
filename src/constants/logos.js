// Single source for every Albor logo the app draws. Files live in
// assets/logo/ and assets/albi/; screens import from here instead of requiring paths directly.
// (app.json points at the same folder for the app icon, splash and notification icon.)

// Albi (orange bookmark) is the brand mark; one file serves light and dark.
const ALBI_MARK = require('../../assets/albi/01-albi-ayrac-karsilama.webp');

export const LOGO_LIGHT = ALBI_MARK;
export const LOGO_DARK = ALBI_MARK;

// Full horizontal lockup (mark + wordmark) for the home screen: navy wordmark
// on light, cream wordmark on dark.
export const LOGO_HORIZONTAL = require('../../assets/logo/AlborYatayMarkaLogosu.png');
export const LOGO_HORIZONTAL_DARK = require('../../assets/logo/AlborYatayMarkaLogosuDark.png');

// Mark used on generated share cards.
export const SHARE_CARD_ICON = ALBI_MARK;

export const getLogo = (isDark) => (isDark ? LOGO_DARK : LOGO_LIGHT);
