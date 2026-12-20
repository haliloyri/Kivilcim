import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import useReducedMotion from '../hooks/useReducedMotion';

// Albi, the Albor mascot: a bookmark. One pose per moment; files live in
// assets/albi/ (transparent, square). Decorative only.
const POSES = {
  karsilama: require('../../assets/albi/01-albi-ayrac-karsilama.webp'),
  kariyer: require('../../assets/albi/02-albi-ayrac-kariyer.png'),
  rozet: require('../../assets/albi/03-albi-ayrac-rozet.png'),
  tamamlama: require('../../assets/albi/04-albi-ayrac-tamamlama.png'),
  paylasma: require('../../assets/albi/05-albi-ayrac-paylasma.webp'),
  kaydetme: require('../../assets/albi/06-albi-ayrac-kaydetme.png'),
  dinleme: require('../../assets/albi/07-albi-ayrac-dinleme.webp'),
  ses_kaydi: require('../../assets/albi/08-albi-ayrac-ses-kaydi.webp'),
  dusunme: require('../../assets/albi/09-albi-ayrac-dusunme.webp'),
  sohbet: require('../../assets/albi/10-albi-ayrac-sohbet.webp'),
  hatirlama: require('../../assets/albi/11-albi-ayrac-hatirlama.webp'),
  gece: require('../../assets/albi/12-albi-ayrac-gece.webp'),
};

const ENTER_MS = 400;
const SWAY_MS = 3600;
const SWAY_DEG = 2;

// Albi stays where the layout puts him. He slides up once, like a bookmark
// drawn out of a page, then sways slightly. With Reduce Motion on he is still.
const Albi = ({ pose, size = 64, style }) => {
  const reduceMotion = useReducedMotion();
  const enter = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      enter.setValue(1);
      sway.setValue(0);
      return undefined;
    }
    const half = (toValue) => Animated.timing(sway, {
      toValue, duration: SWAY_MS / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true,
    });
    const motion = Animated.sequence([
      Animated.timing(enter, {
        toValue: 1, duration: ENTER_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
      Animated.loop(Animated.sequence([half(1), half(-1)])),
    ]);
    motion.start();
    return () => motion.stop();
  }, [reduceMotion, enter, sway]);

  return (
    <Animated.Image
      source={POSES[pose]}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: size, height: size },
        style,
        {
          opacity: enter,
          transform: [
            { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [size * 0.15, 0] }) },
            { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: [`-${SWAY_DEG}deg`, `${SWAY_DEG}deg`] }) },
          ],
        },
      ]}
    />
  );
};

export default Albi;
