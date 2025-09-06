import { Pressable, Text, ViewStyle } from 'react-native';

type Props = {
  title: string;
  onPress?: () => void;
  style?: ViewStyle;
};

export function Button({ title, onPress, style }: Props) {
  return (
    <Pressable onPress={onPress} style={[{ backgroundColor: 'rgba(255,255,255,0.08)', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16 }, style]} accessibilityRole="button" accessibilityLabel={title}>
      <Text style={{ color: 'white', fontFamily: 'Inter' }}>{title}</Text>
    </Pressable>
  );
}


