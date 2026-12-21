const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

let svgTransformerPath;
try {
  svgTransformerPath = require.resolve('react-native-svg-transformer/expo');
} catch (e) {
  svgTransformerPath = require.resolve('react-native-svg-transformer');
}

config.transformer.babelTransformerPath = svgTransformerPath;
config.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg');
config.resolver.sourceExts = [...config.resolver.sourceExts, 'svg'];

module.exports = config;
