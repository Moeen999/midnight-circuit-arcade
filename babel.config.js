// babel-preset-expo adds the Worklets Babel plugin automatically when
// react-native-worklets is installed (it is, as a peer of Reanimated 4).
// Do NOT also list react-native-reanimated/plugin here: applying it twice
// corrupts worklet closures.
module.exports = function (api) {
  api.cache(true);
  return { presets: ['babel-preset-expo'] };
};
