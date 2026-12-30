import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface Props {
  size?: number;
  mono?: boolean;
}

export function PageFreshLogo({ size = 34, mono = false }: Props) {
  const pColor = mono ? '#000000' : '#202124';
  const fColor = mono ? '#000000' : '#1A73E8';
  const leafColor = mono ? '#000000' : '#34A853';

  return (
    <Svg width={size} height={size} viewBox="0 0 128 128">
      <Path
        fill={pColor}
        d="M30 48C30 43.58 33.58 40 38 40C42.42 40 46 43.58 46 48V49.2C50.2 46.2 55.2 44.5 60.5 44.5C61.7 44.5 62.8 44.6 64 44.7V60.2C62.8 59.9 61.5 59.7 60.1 59.7C52.1 59.7 46 65.8 46 73.6C46 81.4 52.1 87.5 60.1 87.5C61.5 87.5 62.8 87.3 64 87V102.2C62.8 102.4 61.7 102.5 60.5 102.5C54.9 102.5 49.8 100.6 46 97.4V110C46 114.42 42.42 118 38 118C33.58 118 30 114.42 30 110Z"
      />
      <Path
        fill={fColor}
        d="M67 45C67 29.8 77.2 19.5 92.2 19.5C96.6 19.5 100 22.8 100 27.1C100 31.4 96.6 34.7 92.2 34.7C86.2 34.7 83 38.6 83 45V49H94.5C98.9 49 102.5 52.6 102.5 57C102.5 61.4 98.9 65 94.5 65H83V74C83 84.5 76.2 94.5 67 99.6Z"
      />
      {!mono && (
        <Path
          fill={fColor}
          opacity={0.22}
          d="M81 58C91.5 58 101 66.2 101 77.8C101 91.2 90.2 102.5 76 102.5C72.6 102.5 69.5 101.8 67 100.6V86.2C69.2 87.1 71.7 87.6 74.3 87.6C81 87.6 85.8 82.8 85.8 76.4C85.8 70.4 81.4 66.1 75.2 65.5V58Z"
        />
      )}
      <Path
        fill={leafColor}
        d="M47 16C58.8 16 66.5 23.2 67 34.8C55.2 34.8 47.4 27.6 47 16Z"
      />
      <Path d="M51 20L63 31" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}
