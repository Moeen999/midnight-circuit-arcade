/**
 * Metro/Babel configuration for Expo SDK 58.
 * babel-preset-expo only auto-includes the worklets plugin when a standalone
 * react-native-worklets package is present; the reanimated wrapper is explicit
 * here so 'worklet' directives are always transformed.
 */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'],
  };
};
