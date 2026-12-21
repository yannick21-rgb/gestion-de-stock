import React, { useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { spacing, radius } from '../theme/spacing';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';

export const Input = ({ label, value, onChangeText, placeholder, error, secureTextEntry = false, keyboardType = 'default', multiline = false, autoCapitalize = 'sentences', autoCorrect = true }) => {
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const styles = useThemedStyles((theme) => ({
    container: { marginBottom: spacing.md },
    label: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, marginBottom: 6, letterSpacing: 0.1 },
    wrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 46, minWidth: 0 },
    wrapperFocused: { borderColor: theme.primary, backgroundColor: theme.white },
    wrapperError: { borderColor: theme.danger },
    wrapperMultiline: { minHeight: 90, alignItems: 'flex-start', paddingTop: spacing.sm },
    input: { flex: 1, minWidth: 0, fontSize: 15, color: theme.text, paddingVertical: 10 },
    inputMultiline: { textAlignVertical: 'top', minHeight: 70 },
    error: { color: theme.danger, fontSize: 12, marginTop: 6, fontWeight: '500' },
  }));

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.wrapper, focused && styles.wrapperFocused, error && styles.wrapperError, multiline && styles.wrapperMultiline]}>
        <TextInput
          accessible
          accessibilityLabel={label || placeholder}
          accessibilityHint={label ? `Saisir ${label}` : 'Saisir du texte'}
          style={[styles.input, multiline && styles.inputMultiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textLight}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          multiline={multiline}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
};
