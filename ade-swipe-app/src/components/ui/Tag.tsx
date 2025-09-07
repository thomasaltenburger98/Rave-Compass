import { Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';

export function Tag({ label, highlight = false }: { label: string; highlight?: boolean }) {
  const gradient = highlight
    ? [colors.accent.techno + '20', colors.accent.techno + '10']
    : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'];
  const borderColor = highlight ? colors.accent.techno + '40' : colors.glass.border;
  const textColor = highlight ? colors.accent.techno : 'rgba(255,255,255,0.8)';

  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor,
      }}
    >
      <Text
        style={{
          color: textColor,
          fontSize: 12,
          fontFamily: 'Inter_500Medium',
          fontWeight: '500',
        }}
      >
        {label}
      </Text>
    </LinearGradient>
  );
}


