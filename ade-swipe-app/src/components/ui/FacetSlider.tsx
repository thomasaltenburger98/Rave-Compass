import React from 'react';
import { View, Text } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '@/theme/tokens';

interface FacetSliderProps {
  labelLeft: string;
  labelRight: string;
  value: number;
  onChange: (value: number) => void;
  iconName?: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  description?: string;
  disabled?: boolean;
}

export function FacetSlider({
  labelLeft,
  labelRight,
  value,
  onChange,
  iconName,
  accentColor = colors.accent.techno,
  description,
  disabled
}: FacetSliderProps) {
  const handleValueChange = (newValue: number) => {
    const roundedValue = Math.round(newValue);
    if (roundedValue !== value) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(roundedValue);
    }
  };

  const getSliderLabels = () => {
    const labels = labelLeft.split(' ↔ ');
    if (labels.length === 2) {
      return { left: labels[0], right: labels[1] };
    }
    return { left: labelLeft, right: labelRight };
  };

  const { left, right } = getSliderLabels();

  return (
    <View style={{ marginVertical: 12, opacity: disabled ? 0.25 : 1 }}>
      {/* Header with icon and description */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        justifyContent: 'space-between'
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          {iconName && (
            <Ionicons
              name={iconName}
              size={20}
              color={accentColor}
              style={{ marginRight: 8 }}
            />
          )}
          <Text style={{
            color: 'rgba(255,255,255,0.9)',
            fontSize: 16,
            fontFamily: 'Inter_500Medium',
            flex: 1
          }}>
            {left} ↔ {right}
          </Text>
        </View>

        {/* Value display */}
        <View style={{
          backgroundColor: accentColor + '20',
          borderColor: accentColor + '40',
          borderWidth: 1,
          borderRadius: 12,
          paddingHorizontal: 8,
          paddingVertical: 4,
          minWidth: 45,
          alignItems: 'center'
        }}>
          <Text style={{
            color: accentColor,
            fontSize: 12,
            fontFamily: 'Inter_600SemiBold'
          }}>
            {value}/10
          </Text>
        </View>
      </View>

      {/* Description */}
      {description && (
        <Text style={{
          color: 'rgba(255,255,255,0.6)',
          fontSize: 12,
          fontFamily: 'Inter_400Regular',
          marginBottom: 12,
          lineHeight: 16
        }}>
          {description}
        </Text>
      )}

      {/* Labels */}
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8
      }}>
        <Text style={{
          color: value <= 3 ? accentColor : 'rgba(255,255,255,0.5)',
          fontSize: 12,
          fontFamily: 'Inter_500Medium'
        }}>
          {left}
        </Text>
        <Text style={{
          color: value >= 8 ? accentColor : 'rgba(255,255,255,0.5)',
          fontSize: 12,
          fontFamily: 'Inter_500Medium'
        }}>
          {right}
        </Text>
      </View>

      {/* Slider */}
      <Slider
        style={{ width: '100%', height: 40 }}
        minimumValue={1}
        maximumValue={10}
        step={1}
        value={value}
        onValueChange={handleValueChange}
        minimumTrackTintColor={accentColor}
        maximumTrackTintColor="rgba(255,255,255,0.2)"
        thumbTintColor={accentColor}
      />

      {/* Value indicators */}
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 4,
        paddingHorizontal: 10
      }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
          <View
            key={num}
            style={{
              width: 2,
              height: 8,
              backgroundColor: num <= value ? accentColor + '80' : 'rgba(255,255,255,0.1)',
              borderRadius: 1
            }}
          />
        ))}
      </View>
    </View>
  );
}