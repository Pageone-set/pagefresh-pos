import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

interface Props {
  photoUri?: string | null;
  accentColor?: string;
  size?: number;
  borderRadius?: number;
}

export function FruitVisual({
  photoUri,
  accentColor = '#F9AB00',
  size = 64,
  borderRadius = 16,
}: Props) {
  if (photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={[styles.photo, { width: size, height: size, borderRadius }]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View style={[styles.artWrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Ellipse cx={32} cy={36} rx={17} ry={18} fill={accentColor} />
        <Circle cx={26} cy={29} r={4} fill="#FFFFFF" opacity={0.28} />
        <Path d="M32 18C33 11 39 9 44 11C42 17 37 19 32 18Z" fill="#34A853" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    backgroundColor: '#F1F3F4',
  },
  artWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
