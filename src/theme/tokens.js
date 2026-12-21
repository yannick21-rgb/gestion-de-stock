/**
 * Tokens de typo et de mouvement.
 * Les couleurs restent dans theme/colors.js (clair/sombre) ; ces valeurs
 * doivent être utilisées par les écrans et composants plutôt que des tailles
 * improvisées.
 */

export const typography = {
  displayXL: { fontSize: 44, lineHeight: 48, fontWeight: '900' },
  display: { fontSize: 34, lineHeight: 38, fontWeight: '900' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '800' },
  titleSm: { fontSize: 15, lineHeight: 20, fontWeight: '800' },
  stat: { fontSize: 20, lineHeight: 26, fontWeight: '900' },
  subtitle: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 21, fontWeight: '400' },
  small: { fontSize: 13, lineHeight: 19, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  tiny: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
};

export const motion = {
  instant: 80,
  fast: 160,
  normal: 240,
  slow: 400,
};