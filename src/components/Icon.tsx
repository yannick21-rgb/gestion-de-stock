import React from 'react';
import { View } from 'react-native';
import { linearIcons, solidIcons } from './iconMap';

export type IconStyle = 'linear' | 'solid';

export type IconProps = {
  name: string;
  style?: IconStyle;
  size?: number;
  color?: string;
};

const ALIASES: Record<string, string> = {
  'more-horizontal': 'dots-h',
  'person-circle-outline': 'user-circle',
  'language-outline': 'globe',
  'notifications-outline': 'notification',
  'cube-outline': 'box',
  'scan-outline': 'scan',
  'cloud-outline': 'cloud',
  'swap-horizontal-outline': 'arrow-left-right',
  'swap-horizontal': 'arrow-left-right',
  'help-circle-outline': 'help',
  'information-circle-outline': 'info',
  'checkmark-circle-outline': 'tick-circle',
  'checkmark-circle': 'tick-circle',
  'warning-outline': 'shield-warning',
  'alert-circle-outline': 'notification',
  'calendar-outline': 'calendar',
  'camera-outline': 'camera',
  'volume-high-outline': 'volume-high',
  'vibrate-outline': 'phone-vibrate',
  'trash-outline': 'trash',
  'chevron-forward': 'arrow-right',
  'ellipse-outline': 'checkbox-empty',
};

export const Icon = ({ name, style = 'linear', size = 24, color = '#1A1D2E' }: IconProps) => {
  const map = (style === 'solid' ? solidIcons : linearIcons) as Record<string, any>;
  const resolved = ALIASES[name] || name;
  const mod = map[resolved] || map[name];
  const SvgComponent: React.ComponentType<any> = (mod && typeof mod === 'object' && 'default' in mod ? (mod as any).default : mod) as any;

  if (!SvgComponent) {
    if (__DEV__) {
      console.warn(`[Icon] "${name}" introuvable en style "${style}". Ajoutez le SVG puis lancez "npm run icons".`);
    }
    return <View style={{ width: size, height: size }} />;
  }
  if (typeof SvgComponent !== 'function' && typeof SvgComponent !== 'object') {
    return <View style={{ width: size, height: size }} />;
  }
  return <SvgComponent width={size} height={size} color={color} fill={color} />;
};
