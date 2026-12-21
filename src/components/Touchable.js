import React from 'react';
import { Pressable } from 'react-native';

export const Touchable = ({ children, onPress, disabled = false, accessibilityLabel, accessibilityHint, style, hitSlop = 10, pressedStyle, ...props }) => {
  const hs = typeof hitSlop === 'number' ? { top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop } : hitSlop;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      hitSlop={hs}
      android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
      style={({ pressed }) => [style, pressed && { opacity: 0.9 }, pressed && pressedStyle].filter(Boolean)}
      {...props}
    >
      {children}
    </Pressable>
  );
};

export default Touchable;
