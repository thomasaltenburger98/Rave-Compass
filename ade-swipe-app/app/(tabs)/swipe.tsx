import { View, Text, Dimensions, ImageBackground, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useFeedQuery } from '@/api/hooks';
import { SwipeDeck } from '@/components/swipe/SwipeDeck';
import { GlassCard } from '@/components/ui/GlassCard';
import { Waveform } from '@/components/ui/Waveform';
import { Tag } from '@/components/ui/Tag';
import { colors } from '@/theme/tokens';
import { NowPlayingPill } from '@/components/ui/NowPlayingPill';
import { AudioPlayer } from '@/components/media/AudioPlayer';

const { width, height } = Dimensions.get('window');

export default function SwipeScreen() {
  const { data, isLoading, error } = useFeedQuery();
  const items = (data ?? []).map((f, i) => ({ ...f, key: `${f.track.id}-${i}` }));
  console.log('########################################################');
  console.log('items', items);
  console.log('########################################################');

  const handleLike = (item: any) => {
    console.log('Liked item:', item.track.title);
  };

  const handleSkip = (item: any) => {
    console.log('Skipped item:', item.track.title);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      
      {/* Header */}
      <View style={{ paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20 }}>
        <Text style={{ 
          color: 'white', 
          fontSize: 32, 
          fontFamily: 'SpaceGrotesk_700Bold',
          textAlign: 'center',
          marginBottom: 8
        }}>
          ADE Swipe
        </Text>
        <Text style={{ 
          color: 'rgba(255,255,255,0.6)', 
          fontSize: 16, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center'
        }}>
          Discover your sound
        </Text>
      </View>

      {/* Cards */}
      <View style={{ flex: 1, paddingHorizontal: 16 }}>
        {isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={colors.accent.techno} />
            <Text style={{ 
              color: 'rgba(255,255,255,0.7)', 
              fontSize: 16, 
              fontFamily: 'Inter_400Regular',
              marginTop: 16
            }}>
              Loading feed…
            </Text>
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ 
              color: 'rgba(255,255,255,0.7)', 
              fontSize: 16, 
              fontFamily: 'Inter_400Regular',
              textAlign: 'center',
              marginBottom: 8
            }}>
              Failed to load feed
            </Text>
            <Text style={{ 
              color: 'rgba(255,255,255,0.5)', 
              fontSize: 14, 
              fontFamily: 'Inter_400Regular',
              textAlign: 'center'
            }}>
              Please check your connection and try again
            </Text>
          </View>
        ) : items.length > 0 ? (
          <SwipeDeck
            items={items}
            onLike={handleLike}
            onSkip={handleSkip}
            renderCard={(item, isActive) => {
              console.log('isActive: ' + isActive + ' for item: ' + item.track.title);
              return (
                <View>
                
                <GlassCard 
                  style={{ height: height * 0.65, width: width - 32 }}
                  accentColor={colors.accent.techno}
                >
                  {/* Artist & Track */}
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{ 
                      color: 'white', 
                      fontSize: 28, 
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginBottom: 4
                    }}>
                      {item.artist.name}
                    </Text>
                    {/* <Text style={{ 
                      color: 'rgba(255,255,255,0.8)', 
                      fontSize: 18, 
                      fontFamily: 'Inter_400Regular'
                    }}>
                      {item.track.title}
                    </Text> */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    <View
                            style={{
                              alignSelf: 'flex-start',
                              backgroundColor: 'rgba(255,255,255,0.12)',
                              borderRadius: 16,
                              paddingHorizontal: 12,
                              paddingVertical: 4,
                              marginRight: 6,
                              marginBottom: 6,
                              flexDirection: 'row',
                              alignItems: 'center',
                            }}
                          >
                            <Text
                              style={{
                                color: 'white',
                                fontSize: 14,
                                fontFamily: 'Inter_600SemiBold',
                                letterSpacing: 0.2,
                              }}
                            >
                              {item.artist.genre_str}
                            </Text>
                          </View>
                      { item.artist.facets?.slice(0,2).map((f) => {
                        return (
                          <View
                            key={f.facet.id}
                            style={{
                              alignSelf: 'flex-start',
                              backgroundColor: colors.accent.techno,
                              borderRadius: 16,
                              paddingHorizontal: 12,
                              paddingVertical: 4,
                              marginRight: 6,
                              marginBottom: 6,
                              flexDirection: 'row',
                              alignItems: 'center',
                            }}
                          >
                            <Text
                              style={{
                                color: 'white',
                                fontSize: 14,
                                fontFamily: 'Inter_600SemiBold',
                                letterSpacing: 0.2,
                              }}
                            >
                              {f.facet.label}
                            </Text>
                          </View>
                        );
                      }) }
                      </View>
                  </View>

                  {/* Event info */}
                  {/* {item.event && (
                    <View style={{ marginBottom: 20 }}>
                      <Tag label={item.event.name} />
                    </View>
                  )} */}

                  {/* Audio Player Widget */}
                  <View style={{ 
                    flex: 1, 
                    backgroundColor: 'rgba(255,255,255,0.08)', 
                    borderRadius: 20,
                    marginBottom: 20,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.1)',
                    overflow: 'hidden'
                  }}>
                    {isActive && (
                      <AudioPlayer
                        track={item.track}
                        artist={item.artist}
                        autoPlay={isActive}
                        lazyLoad={true}
                        isVisible={isActive}
                        useYouTubeFallback={false}
                        onReady={() => console.log('Audio ready for:', item.track.title)}
                        onEnd={() => console.log('Audio ended for:', item.track.title)}
                      />
                    )}
                  </View>

                  {/* Waveform */}
                  {/* <View style={{ height: 60, justifyContent: 'center' }}>
                    <Waveform width={width - 112} height={60} progress={0.3} />
                  </View> */}
                </GlassCard>
              </View>
              );
            }}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ 
              color: 'rgba(255,255,255,0.7)', 
              fontSize: 16, 
              fontFamily: 'Inter_400Regular',
              textAlign: 'center'
            }}>
              No tracks available
            </Text>
            <Text style={{ 
              color: 'rgba(255,255,255,0.5)', 
              fontSize: 14, 
              fontFamily: 'Inter_400Regular',
              textAlign: 'center',
              marginTop: 8
            }}>
              Check back later for new music
            </Text>
          </View>
        )}
      </View>

      <StatusBar style="light" />
      <NowPlayingPill />
    </View>
  );
}


