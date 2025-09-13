import React from 'react';
import { View, Text, Image, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { Festival } from '@/utils/types';
import { colors, motion, radii } from '@/theme/tokens';

const { width: screenWidth } = Dimensions.get('window');
const cardWidth = screenWidth - 48; // 24px margin on each side

export interface FestivalCardProps {
  festival: Festival;
  isSelected: boolean;
  isLoading?: boolean;
  onPress: (festival: Festival) => void;
  onPressComplete?: () => void;
}

export function FestivalCard({ 
  festival, 
  isSelected, 
  isLoading = false,
  onPress, 
  onPressComplete 
}: FestivalCardProps) {
  const scale = useSharedValue(1);
  const selectedScale = useSharedValue(isSelected ? 1 : 0);

  React.useEffect(() => {
    selectedScale.value = withSpring(isSelected ? 1 : 0, {
      damping: 15,
      stiffness: 120,
    });
  }, [isSelected]);

  const handlePress = () => {
    if (isLoading) return;
    
    // Animate press feedback
    scale.value = withSpring(0.95, { damping: 10, stiffness: 400 }, () => {
      scale.value = withSpring(1, { damping: 10, stiffness: 400 });
    });
    
    // Call the onPress handler
    runOnJS(() => {
      onPress(festival);
      setTimeout(() => onPressComplete?.(), 100);
    })();
  };

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const selectedOverlayStyle = useAnimatedStyle(() => {
    const opacity = interpolate(selectedScale.value, [0, 1], [0, 1]);
    const borderOpacity = interpolate(selectedScale.value, [0, 1], [0, 0.6]);
    
    return {
      opacity,
      borderColor: `${colors.accent.techno}${Math.round(borderOpacity * 255).toString(16).padStart(2, '0')}`,
    };
  });

  const checkmarkStyle = useAnimatedStyle(() => {
    const scale = interpolate(selectedScale.value, [0, 1], [0.5, 1]);
    const opacity = selectedScale.value;
    
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatDateRange = (startDate: string, endDate: string) => {
    const start = formatDate(startDate);
    const end = formatDate(endDate);
    return `${start} - ${end}`;
  };

  return (
    <Animated.View style={[cardAnimatedStyle, { marginBottom: 16 }]}>
      <TouchableOpacity
        onPress={handlePress}
        disabled={isLoading}
        style={{
          width: cardWidth,
          height: 220,
          borderRadius: radii.xl,
          overflow: 'hidden',
        }}
        activeOpacity={0.9}
      >
        {/* Background Image */}
        <View style={{ position: 'relative', flex: 1 }}>
          {festival.image ? (
            <Image
              source={{ uri: festival.image }}
              style={{
                width: '100%',
                height: '100%',
                backgroundColor: colors.bg[1],
              }}
              resizeMode="cover"
            />
          ) : (
            <View
              style={{
                width: '100%',
                height: '100%',
                backgroundColor: colors.bg[1],
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.glass.border, fontSize: 16 }}>
                No Image
              </Text>
            </View>
          )}
          
          {/* Gradient Overlay */}
          <LinearGradient
            colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.7)']}
            style={{
              position: 'absolute',
              inset: 0,
            }}
          />
          
          {/* Content */}
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: 20,
            }}
          >
            <Text
              style={{
                color: 'white',
                fontSize: 24,
                fontWeight: 'bold',
                marginBottom: 8,
                textShadowColor: 'rgba(0,0,0,0.5)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 2,
              }}
              numberOfLines={2}
            >
              {festival.name}
            </Text>
            
            <View style={{ flexDirection: 'row', marginBottom: 4 }}>
              <Text
                style={{
                  color: 'rgba(255,255,255,0.9)',
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                {festival.city}, {festival.country}
              </Text>
            </View>
            
            <Text
              style={{
                color: 'rgba(255,255,255,0.8)',
                fontSize: 14,
                marginBottom: 8,
              }}
            >
              {formatDateRange(festival.startDate, festival.endDate)}
            </Text>
            
            {festival.eventCount && (
              <Text
                style={{
                  color: colors.accent.techno,
                  fontSize: 14,
                  fontWeight: '600',
                }}
              >
                {festival.eventCount} events
              </Text>
            )}
            
            {festival.topGenres && festival.topGenres.length > 0 && (
              <View style={{ flexDirection: 'row', marginTop: 4, flexWrap: 'wrap' }}>
                {festival.topGenres.slice(0, 3).map((genre, index) => (
                  <Text
                    key={genre}
                    style={{
                      color: 'rgba(255,255,255,0.7)',
                      fontSize: 12,
                      marginRight: 8,
                    }}
                  >
                    {genre}{index < Math.min(festival.topGenres!.length - 1, 2) ? ' •' : ''}
                  </Text>
                ))}
              </View>
            )}
          </View>
          
          {/* Selection Overlay */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                inset: 0,
                backgroundColor: `${colors.accent.techno}10`,
                borderRadius: radii.xl,
                borderWidth: 3,
                borderColor: colors.accent.techno,
              },
              selectedOverlayStyle,
            ]}
            pointerEvents="none"
          />
          
          {/* Checkmark */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 16,
                right: 16,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.accent.techno,
                justifyContent: 'center',
                alignItems: 'center',
              },
              checkmarkStyle,
            ]}
            pointerEvents="none"
          >
            <Text
              style={{
                color: colors.bg[0],
                fontSize: 18,
                fontWeight: 'bold',
              }}
            >
              ✓
            </Text>
          </Animated.View>
          
          {/* Loading Overlay */}
          {isLoading && (
            <View
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,0.5)',
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: radii.xl,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  borderWidth: 3,
                  borderColor: colors.accent.techno,
                  borderTopColor: 'transparent',
                }}
              />
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}