import { View, Text } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';
import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';

type Props = {
  videoId: string;
  autoPlay?: boolean;
  onReady?: () => void;
  onEnd?: () => void;
  showVideo?: boolean;
};

export function YouTubePlayer({ videoId, autoPlay = true, onReady, onEnd, showVideo = true }: Props) {
  const playerRef = useRef(null);

  return (
    <View style={{ width: '100%', alignItems: 'center' }}>
      <YoutubePlayer
        ref={playerRef}
        height={showVideo ? 200 : 0}
        play={autoPlay}
        videoId={videoId}
        onReady={onReady}
        onChangeState={(state) => state === 'ended' && onEnd?.()}
      />
      {!showVideo && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Ionicons name="logo-youtube" size={20} color="#FF0000" />
          <Text style={{ color: 'white', marginLeft: 8 }}>Stream via YouTube</Text>
        </View>
      )}
    </View>
  );
}
