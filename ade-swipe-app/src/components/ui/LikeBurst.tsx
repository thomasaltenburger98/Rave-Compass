import LottieView from 'lottie-react-native';
import { ViewStyle } from 'react-native';

type Props = { visible: boolean; style?: ViewStyle };

export function LikeBurst({ visible, style }: Props) {
  if (!visible) return null;
  return (
    <LottieView
      autoPlay
      loop={false}
      source={require('../../../assets/lottie/like-burst.json')}
      style={[{ width: 160, height: 160 }, style]}
    />
  );
}


