// Reexport the native module. On web, it will be resolved to CustomMapsNativeModule.web.ts
// and on native platforms to CustomMapsNativeModule.ts
export { default } from './src/CustomMapsNativeModule';
export { default as CustomMapsNativeModuleView } from './src/CustomMapsNativeModuleView';
export * from  './src/CustomMapsNativeModule.types';
