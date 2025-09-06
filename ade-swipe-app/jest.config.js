module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: ['@testing-library/jest-native/extend-expect', '<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|expo(nent)?|expo|@expo|expo-modules-core|expo-asset|expo-constants|expo-linking|expo-font|expo-haptics|expo-image|expo-linear-gradient|react-native-gesture-handler|react-native-reanimated|react-native-webview|@unimodules|unimodules|native-base|lottie-react-native|@shopify/react-native-skia)/)'
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};


