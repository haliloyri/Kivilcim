/**
 * ShareCardArt
 *
 * Illustrated layers for the art share-card themes ('petrol', 'paper',
 * 'dawn'). Plain gradient themes have no `art` key and render none of this.
 *
 *   ShareCardArtBackground  full-card mist / glow / hills, behind everything
 *   ShareCardArtTop         lightbulb above the text (none for 'dawn')
 *   ShareCardArtBottom      open book (and the rising sun for 'dawn')
 *
 * Top and bottom sit in the layout flow, and ShareCardCanvas reserves their
 * height when fitting the text, so the drawings never sit under the words.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect, Circle, Path, G } from 'react-native-svg';

const PALETTE = {
  petrol: { glow: '#E9A94B', mist: '#7CC0B6', hill: '#0F2B29', bulb: '#E9A94B', rays: '#E9A94B' },
  paper: { glow: '#E2EDEA', mist: '#1F5F5B', bulb: '#1F5F5B', rays: '#C89B3C', ink: '#1F5F5B' },
  dawn: { glow: '#F0C170', sun: '#F0C170', star: '#F7F3EC' },
};

// The open book, centred on (0, 3) in a 140-wide box (y -14 … 20).
const BOOK = 'M-70 8 Q-35 -6 0 6 Q35 -6 70 8 L70 20 Q35 8 0 20 Q-35 8 -70 20Z';

export const ShareCardArtBackground = ({ art, width, height, glowY }) => {
  const p = PALETTE[art];
  if (!p) return null;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="glow" cx={width / 2} cy={glowY} r={width * 0.62} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={p.glow} stopOpacity={art === 'paper' ? 1 : art === 'dawn' ? 0.6 : 0.35} />
          <Stop offset={art === 'dawn' ? '0.4' : '0.5'} stopColor={p.glow} stopOpacity={art === 'paper' ? 0.5 : 0.18} />
          <Stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </RadialGradient>
        {art === 'petrol' ? (
          <RadialGradient id="mist" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={p.mist} stopOpacity="0.18" />
            <Stop offset="1" stopColor={p.mist} stopOpacity="0" />
          </RadialGradient>
        ) : null}
      </Defs>

      {art === 'petrol' ? (
        <>
          <Circle cx={width * 0.15} cy={height * 0.62} r={width * 0.45} fill="url(#mist)" />
          <Circle cx={width * 0.88} cy={height * 0.4} r={width * 0.42} fill="url(#mist)" />
        </>
      ) : null}

      <Rect x="0" y="0" width={width} height={height} fill="url(#glow)" />

      {art === 'petrol' ? (
        <Path
          d={`M0 ${glowY + 40} Q${width * 0.15} ${glowY - 40} ${width * 0.26} ${glowY + 20} T${width * 0.52} ${glowY - 10} T${width * 0.78} ${glowY + 25} T${width} ${glowY - 40} V${height} H0Z`}
          fill={p.hill}
          opacity={0.55}
        />
      ) : null}

      {art === 'paper' ? (
        <G stroke={p.mist} strokeOpacity={0.12} strokeWidth={4} fill="none">
          <Path d={`M-40 ${glowY + 10} Q${width * 0.25} ${glowY - 40} ${width * 0.5} ${glowY + 10} T${width + 40} ${glowY}`} />
          <Path d={`M-40 ${glowY + 45} Q${width * 0.27} ${glowY - 5} ${width * 0.53} ${glowY + 45} T${width + 40} ${glowY + 35}`} />
        </G>
      ) : null}

      {art === 'dawn' ? (
        <G fill={p.star} opacity={0.5}>
          <Circle cx={width * 0.36} cy={height * 0.18} r={4} />
          <Circle cx={width * 0.82} cy={height * 0.16} r={5} />
          <Circle cx={width * 0.9} cy={height * 0.22} r={3} />
          <Circle cx={width * 0.22} cy={height * 0.28} r={3} />
          <Circle cx={width * 0.66} cy={height * 0.6} r={3} />
        </G>
      ) : null}
    </Svg>
  );
};

// Lightbulb in a 60×60 box centred on 0,0.
export const ShareCardArtTop = ({ art, size }) => {
  const p = PALETTE[art];
  if (!p || !p.bulb) return null;
  return (
    <Svg width={size} height={size} viewBox="-30 -30 60 60" style={{ alignSelf: 'center' }}>
      <G stroke={p.bulb} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M-9 4a12 12 0 1 1 18 0c-3 3-4 5-4 8h-10c0-3-1-5-4-8z" />
        <Path d="M-4 16h8M-3 19h6" />
        <Path d="M0-20v-6M14-14l4-4M-14-14l-4-4M20 0h6M-20 0h-6" stroke={p.rays} />
      </G>
    </Svg>
  );
};

export const hasArtTop = (art) => Boolean(PALETTE[art]?.bulb);

// Book (and sun) in a 200×84 box: x -100 … 100, y -60 … 24.
export const ARTWORK_BOTTOM_RATIO = 200 / 84;

export const ShareCardArtBottom = ({ art, height }) => {
  const p = PALETTE[art];
  if (!p) return null;
  const width = Math.round(height * ARTWORK_BOTTOM_RATIO);
  return (
    <Svg width={width} height={height} viewBox="-100 -60 200 84" style={{ alignSelf: 'center' }}>
      {art === 'dawn' ? (
        <>
          <G stroke={p.sun} strokeOpacity={0.5} strokeWidth={1.2} strokeLinecap="round">
            <Path d="M0 -46v-12M-34 -32l-8-8M34 -32l8-8M-50 0h-12M50 0h12" />
          </G>
          <Circle cx="0" cy="4" r="42" fill={p.sun} opacity={0.85} />
        </>
      ) : null}

      {art === 'paper' ? (
        <G stroke={p.ink} strokeWidth={1.6} fill="none" strokeLinejoin="round">
          <Path d={BOOK} fill="#FFFDF9" />
          <Path d="M-62 2 Q-31 -12 0 0 Q31 -12 62 2" fill="none" />
          <Path d="M0 0v20" fill="none" />
          <Path d="M-40 -18l-6-8M0 -16v-10M40 -18l6-8" stroke={p.rays} strokeWidth={1.2} strokeLinecap="round" fill="none" />
        </G>
      ) : (
        <G>
          <Path d={BOOK} fill="#F7F3EC" />
          <Path d="M-66 4 Q-33 -10 0 2 Q33 -10 66 4" stroke="#EDE7DD" strokeWidth={2} fill="none" />
          <Path d="M-60 0 Q-30 -14 0 -2 Q30 -14 60 0" stroke="#E4DDD2" strokeWidth={2} fill="none" />
          <Path d="M0 -2v22" stroke="#C8B9A4" strokeWidth={1} />
        </G>
      )}
    </Svg>
  );
};
