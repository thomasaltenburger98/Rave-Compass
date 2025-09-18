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

const { width } = Dimensions.get('window');
const INTRO_SHOWN_KEY = 'recommendedFilterIntroShown';

interface RecommendedFilterIntroScreenContentParams {
    handleStartSwiping(): Promise<void>,
    handleLater(): Promise<void>
}

export default function RecommendedFilterIntroScreenContent(params: RecommendedFilterIntroScreenContentParams) {
    return (

        <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
            {/* Background gradient */}
            <LinearGradient
                colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ position: 'absolute', inset: 0 }}
            />

            {/* Back Button */}
            <View style={{ paddingTop: 60, paddingHorizontal: 24, paddingBottom: 10 }}>
                <Pressable
                    onPress={() => router.back()}
                    style={{
                        padding: 8,
                        borderRadius: 20,
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.2)',
                        alignSelf: 'flex-start'
                    }}
                >
                    <Ionicons name="arrow-back" size={24} color="white" />
                </Pressable>
            </View>

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 32 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Hero Icon */}
                <View style={{
                    width: 120,
                    height: 120,
                    borderRadius: 60,
                    backgroundColor: colors.accent.techno + '20',
                    justifyContent: 'center',
                    alignItems: 'center',
                    alignSelf: 'center',
                    marginBottom: 28,
                    borderWidth: 2,
                    borderColor: colors.accent.techno + '40'
                }}>
                    <Ionicons name="heart" size={60} color={colors.accent.techno} />
                </View>

                {/* Title */}
                <Text style={{
                    color: 'white',
                    fontSize: 32,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    textAlign: 'center',
                    marginBottom: 16
                }}>
                    Personalisierte Events
                </Text>

                {/* Description */}
                <Text style={{
                    color: 'rgba(255,255,255,0.7)',
                    fontSize: 18,
                    fontFamily: 'Inter_400Regular',
                    textAlign: 'center',
                    lineHeight: 24,
                    marginBottom: 16
                }}>
                    Unser Algorithmus lernt deine Musikvorlieben und empfiehlt dir Events, die genau deinen Geschmack treffen.
                </Text>

                {/* Benefits List */}
                <View style={{ marginBottom: 48, alignSelf: 'stretch' }}>
                    {/* Benefit 1 */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                        <View style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: colors.accent.techno + '30',
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginRight: 16
                        }}>
                            <Ionicons name="musical-notes" size={18} color={colors.accent.techno} />
                        </View>
                        <Text style={{
                            color: 'rgba(255,255,255,0.8)',
                            fontSize: 16,
                            fontFamily: 'Inter_400Regular',
                            flex: 1
                        }}>
                            Bessere Empfehlungen durch Swiping
                        </Text>
                    </View>

                    {/* Benefit 2 */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                        <View style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: colors.accent.hard + '30',
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginRight: 16
                        }}>
                            <Ionicons name="flash" size={18} color={colors.accent.hard} />
                        </View>
                        <Text style={{
                            color: 'rgba(255,255,255,0.8)',
                            fontSize: 16,
                            fontFamily: 'Inter_400Regular',
                            flex: 1
                        }}>
                            Entdecke neue Künstler & Events
                        </Text>
                    </View>

                    {/* Benefit 3 */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 32 }}>
                        <View style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: colors.accent.dnb + '30',
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginRight: 16
                        }}>
                            <Ionicons name="person" size={18} color={colors.accent.dnb} />
                        </View>
                        <Text style={{
                            color: 'rgba(255,255,255,0.8)',
                            fontSize: 16,
                            fontFamily: 'Inter_400Regular',
                            flex: 1
                        }}>
                            Einzigartige persönliche Erfahrung
                        </Text>
                    </View>

                    {/* Fallback Information */}
                    <View style={{
                        backgroundColor: 'rgba(255, 149, 0, 0.1)',
                        borderLeftWidth: 3,
                        borderLeftColor: '#FF9500',
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        borderRadius: 8
                    }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                            <Ionicons name="information-circle" size={16} color="#FF9500" style={{ marginRight: 8 }} />
                            <Text style={{
                                color: '#FF9500',
                                fontSize: 14,
                                fontFamily: 'Inter_500Medium'
                            }}>
                                Keine Zeit zum Swipen?
                            </Text>
                        </View>
                        <Text style={{
                            color: 'rgba(255,255,255,0.8)',
                            fontSize: 14,
                            fontFamily: 'Inter_400Regular',
                            lineHeight: 18
                        }}>
                            Kein Problem! Wir verwenden deine bereits ausgewählten Genres und Vibes aus dem Onboarding für personalisierte Events.
                        </Text>
                    </View>
                </View>

                {/* Action Buttons */}
                <View style={{ gap: 12, marginBottom: 40 }}>
                    {/* Start Swiping Button */}
                    <Pressable
                        onPress={params.handleStartSwiping}
                        style={{
                            backgroundColor: colors.accent.techno,
                            paddingHorizontal: 48,
                            paddingVertical: 16,
                            borderRadius: 30,
                            alignItems: 'center',
                            shadowColor: colors.accent.techno,
                            shadowOffset: { width: 0, height: 8 },
                            shadowOpacity: 0.3,
                            shadowRadius: 16,
                            elevation: 8,
                            flexDirection: 'row',
                            justifyContent: 'center'
                        }}
                    >
                        <Ionicons name="heart" size={20} color="white" style={{ marginRight: 8 }} />
                        <Text style={{
                            color: 'white',
                            fontSize: 18,
                            fontFamily: 'SpaceGrotesk_700Bold'
                        }}>
                            Jetzt mit Swipen starten
                        </Text>
                    </Pressable>

                    {/* Later Button */}
                    <Pressable
                        onPress={params.handleLater}
                        style={{
                            backgroundColor: 'rgba(255,255,255,0.1)',
                            paddingHorizontal: 48,
                            paddingVertical: 16,
                            borderRadius: 30,
                            alignItems: 'center',
                            flexDirection: 'row',
                            justifyContent: 'center'
                        }}
                    >
                        <Ionicons name="time" size={20} color="rgba(255,255,255,0.8)" style={{ marginRight: 8 }} />
                        <Text style={{
                            color: 'rgba(255,255,255,0.8)',
                            fontSize: 18,
                            fontFamily: 'SpaceGrotesk_700Bold'
                        }}>
                            Später - Events jetzt anzeigen
                        </Text>
                    </Pressable>
                </View>
            </ScrollView>

            <StatusBar style="light" />
        </View>
    )
}