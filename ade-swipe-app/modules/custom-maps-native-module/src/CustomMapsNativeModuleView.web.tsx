import * as React from 'react';

import { CustomMapsNativeModuleViewProps } from './CustomMapsNativeModule.types';

export default function CustomMapsNativeModuleView(props: CustomMapsNativeModuleViewProps) {
  return (
    <div>
      <iframe
        style={{ flex: 1 }}
        src={props.url}
        onLoad={() => props.onLoad({ nativeEvent: { url: props.url } })}
      />
    </div>
  );
}
