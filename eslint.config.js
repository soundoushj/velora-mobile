// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  {
    ignores: ['dist/*', '.expo/*', 'tests/*'],
    rules: {
      // `useRef(new Animated.Value(0)).current` is React Native's documented animation pattern. The rule below targets
      // the React Compiler and flags every such use as an error, so it is switched off for this project.
      'react-hooks/refs': 'off',
    },
  },
]);
