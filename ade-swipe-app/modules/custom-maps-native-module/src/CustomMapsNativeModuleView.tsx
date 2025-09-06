import { requireNativeView } from 'expo';
import * as React from 'react';

import { CustomMapsNativeModuleViewProps } from './CustomMapsNativeModule.types';

const NativeView: React.ComponentType<CustomMapsNativeModuleViewProps> =
  requireNativeView('CustomMapsNativeModule');

export default function CustomMapsNativeModuleView(props: CustomMapsNativeModuleViewProps) {
  return <NativeView {...props} />;
}
