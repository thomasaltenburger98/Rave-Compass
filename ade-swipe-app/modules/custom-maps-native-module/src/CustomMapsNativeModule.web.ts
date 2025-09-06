import { registerWebModule, NativeModule } from 'expo';

import { ChangeEventPayload } from './CustomMapsNativeModule.types';

type CustomMapsNativeModuleEvents = {
  onChange: (params: ChangeEventPayload) => void;
}

class CustomMapsNativeModule extends NativeModule<CustomMapsNativeModuleEvents> {
  PI = Math.PI;
  async setValueAsync(value: string): Promise<void> {
    this.emit('onChange', { value });
  }
  hello() {
    return 'Hello world! 👋';
  }
};

export default registerWebModule(CustomMapsNativeModule, 'CustomMapsNativeModule');
