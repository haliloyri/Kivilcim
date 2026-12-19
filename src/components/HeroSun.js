import React from 'react';
import Svg, { Line, Path } from 'react-native-svg';

const RAYS = [
  [16.2, 41, 5.8, 35],
  [33, 24.2, 27, 13.8],
  [56, 18, 56, 6],
  [79, 24.2, 85, 13.8],
  [95.8, 41, 106.2, 35],
];

// Ufuktan doğan yarım güneş. Alt kenarı, oturduğu yüzeyin alt kenarıyla çakışır.
const HeroSun = ({ color, style }) => (
  <Svg width={112} height={64} viewBox="0 0 112 64" pointerEvents="none" style={style}>
    <Path d="M20 64 A36 36 0 0 1 92 64 Z" fill={color} />
    {RAYS.map(([x1, y1, x2, y2]) => (
      <Line key={`${x1}-${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={3} strokeLinecap="round" />
    ))}
  </Svg>
);

export default HeroSun;
