// test/loader.mjs — Chargeur ESM personnalisé pour intercepter react-native et async-storage
// Remplace les module React Native (non disponibles en Node.js) par des mocks.

const mockAsyncStorage = {
  async setItem() {},
  async getItem() { return null; },
  async removeItem() {},
  async clear() {},
  async multiSet() {},
  async multiGet() { return []; },
};

const mockReactNative = {
  Platform: { OS: 'ios', select: () => ({ ios: true }) },
  StatusBar: { style: () => ({}) },
  Dimensions: { get: () => ({ window: { width: 375, height: 812 } }) },
  AppRegistry: { registerComponent: () => {}, obtainComponent: () => ({}), runApplication: () => {} },
  ColorPropType: null,
  Text: 'Text',
  View: 'View',
  ScrollView: 'ScrollView',
  TextInput: 'TextInput',
  FlatList: 'FlatList',
  Image: 'Image',
  ImageBackground: 'ImageBackground',
  TouchableOpacity: 'TouchableOpacity',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  SafeAreaView: 'SafeAreaView',
};

// Retourne un module virtuel pour react-native et async-storage
function createModule(exports) {
  return {
    __esModule: true,
    ...exports,
  };
}

export async function load(url, context, nextLoad) {
  const normalized = url.replace(/^file:\/\//, '');

  // Intercepter react-native
  if (normalized.includes('react-native')) {
    const mod = createModule(mockReactNative);
    return {
      module: mod,
      meta: { url },
      format: 'module',
      shortCircuit: true,
    };
  }

  // Intercepter async-storage
  if (normalized.includes('@react-native-async-storage')) {
    const mod = createModule(mockAsyncStorage);
    return {
      module: mod,
      meta: { url },
      format: 'module',
      shortCircuit: true,
    };
  }

  // Pas d'interception
  return nextLoad(url, context);
}