import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';

export function Tag({ label }: { label: string }) {
  return (
    <LinearGradient
      colors={[colors.accent.techno + '20', colors.accent.techno + '10']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ 
        paddingHorizontal: 12, 
        paddingVertical: 6, 
        borderRadius: 999, 
        borderWidth: 1, 
        borderColor: colors.accent.techno + '40'
      }}
    >
      <Text style={{ 
        color: colors.accent.techno, 
        fontSize: 12, 
        fontFamily: 'Inter_500Medium',
        fontWeight: '500'
      }}>
        {label}
      </Text>
    </LinearGradient>
  );
}


