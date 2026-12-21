import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const glowPalettes = {
  produit: {
    gradient: ['#7CF09A', '#23B867', '#0E8A4E'],
    shadow: 'rgba(14, 138, 78, 0.45)',
  },
  mouvement: {
    gradient: ['#8FD3FF', '#3F8EF7', '#1E5ECE'],
    shadow: 'rgba(30, 94, 206, 0.45)',
  },
  alerte: {
    gradient: ['#FFD27A', '#FF9F3D', '#F0601A'],
    shadow: 'rgba(240, 96, 26, 0.45)',
  },
  ok: {
    gradient: ['#9DF4C3', '#34C77B', '#0FA05C'],
    shadow: 'rgba(15, 160, 92, 0.45)',
  },
  graphene: {
    gradient: ['#AEF0FF', '#5EC8F7', '#1D9BE0'],
    shadow: 'rgba(29, 155, 224, 0.45)',
  },
};

const VALID_GLYPHS = {
  'home-outline': true,
  'cube-outline': true,
  'swap-horizontal-outline': true,
  'bar-chart-outline': true,
  'calendar-outline': true,
  'alert-circle-outline': true,
  'warning-outline': true,
  'checkmark-circle-outline': true,
  'receipt-outline': true,
  'list-outline': true,
  'search-outline': true,
  'close-circle-outline': true,
  'add-outline': true,
};

export const GlossyIcon = ({ name, type = 'produit', size = 48, iconSize, radius = size * 0.28 }) => {
  const palette = glowPalettes[type] || glowPalettes.produit;
  const safeName = VALID_GLYPHS[name] ? name : 'cube-outline';
  if (__DEV__ && !VALID_GLYPHS[name]) {
    console.warn(`[GlossyIcon] "${name}" invalide, fallback cube-outline.`);
  }
  const glyph = iconSize || Math.round(size * 0.48);

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: radius,
          shadowColor: palette.shadow,
          shadowOffset: { width: 0, height: size * 0.09 },
          shadowOpacity: 0.55,
          shadowRadius: size * 0.09,
          elevation: 6,
        },
      ]}
    >
      <LinearGradient
        colors={palette.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.base,
          {
            borderRadius: radius,
          },
        ]}
      >
        <View style={[styles.inner, { borderRadius: radius - 2 }]}>
          <View
            style={[
              styles.gloss,
              {
                borderRadius: radius - 2,
              },
            ]}
          />
          <View
            style={[
              styles.lowerSheen,
              {
                borderRadius: radius - 2,
              },
            ]}
          />
          <View style={styles.glyphWrap}>
            <Ionicons name={safeName} size={glyph} color="#FFFFFF" />
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'visible',
  },
  base: {
    flex: 1,
    overflow: 'hidden',
  },
  inner: {
    flex: 1,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  gloss: {
    position: 'absolute',
    top: '4%',
    left: '8%',
    right: '8%',
    height: '42%',
    backgroundColor: 'rgba(255,255,255,0.42)',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    transform: [{ skewY: '-8deg' }],
  },
  lowerSheen: {
    position: 'absolute',
    bottom: '8%',
    left: '12%',
    right: '12%',
    height: '26%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    transform: [{ skewY: '6deg' }],
  },
  glyphWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});