import React, { useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';

import { colors } from '@/theme/tokens';
import { useFilterStore } from '@/state/useFilterStore';
import RecommendedFilterIntroScreenContent from './RecommendedFilterIntroScreenContent';
import { useSwipeData } from '@/hooks/useSwipeData';

const { width } = Dimensions.get('window');
const INTRO_SHOWN_KEY = 'recommendedFilterIntroShown';

// Helper function to check if intro has been shown
export const hasIntroBeenShown = async (): Promise<boolean> => {
    try {
        const shown = await AsyncStorage.getItem(INTRO_SHOWN_KEY);
        return shown === 'true';
    } catch (error) {
        console.warn('Failed to check intro status:', error);
        return false;
    }
};

export default function RecommendedFilterIntroScreen() {
    const { setPersonalizedEvents } = useFilterStore();
    const { hasSwipedBefore, incrementSwipeCount, isLoading: swipeDataLoading } = useSwipeData();

    // Mark intro as shown when component mounts
    useEffect(() => {
        const markIntroAsShown = async () => {
            try {
                await AsyncStorage.setItem(INTRO_SHOWN_KEY, 'true');
            } catch (error) {
                console.warn('Failed to mark intro as shown:', error);
            }
        };
        markIntroAsShown();
    }, []);

    const handleStartSwiping = async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        incrementSwipeCount();
        router.push('/(tabs)/swipe');
    };

    const handleLater = async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setPersonalizedEvents(true);
        router.push('/(tabs)/discover');
    };

    return (


        <RecommendedFilterIntroScreenContent
            handleStartSwiping={handleStartSwiping}
            handleLater={handleLater} />


    );
}