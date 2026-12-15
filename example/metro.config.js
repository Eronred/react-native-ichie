// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const root = path.resolve(__dirname, '..');
const config = getDefaultConfig(__dirname);

// Use the library straight from ../src, and make sure it shares this app's
// copies of react, react-native and expo instead of the ones in ../node_modules.
const shared = ['react', 'react-native', 'expo', 'expo-modules-core'];
const escape = (s) => s.replace(/[/\\]/g, '[/\\\\]');

config.watchFolders = [root];
config.resolver.blockList = shared.map(
  (name) => new RegExp(`^${escape(path.join(root, 'node_modules', name))}[/\\\\].*$`)
);
config.resolver.extraNodeModules = {
  'react-native-ichie': path.join(root, 'src'),
  ...Object.fromEntries(shared.map((name) => [name, path.join(__dirname, 'node_modules', name)])),
};
config.resolver.nodeModulesPaths = [path.join(__dirname, 'node_modules')];

module.exports = config;
