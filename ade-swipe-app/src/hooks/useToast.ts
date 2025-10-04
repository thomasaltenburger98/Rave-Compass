import { Alert, Platform, ToastAndroid } from 'react-native';
import * as Haptics from 'expo-haptics';

export const useToast = () => {
  const showError = (message: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.LONG);
    } else {
      Alert.alert("Error", message, [{ text: "OK" }]);
    }
  };

  const showSuccess = (message: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert("Success", message, [{ text: "OK" }]);
    }
  };

  const showInfo = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert("Info", message, [{ text: "OK" }]);
    }
  };

  return {
    showError,
    showSuccess,
    showInfo
  };
};