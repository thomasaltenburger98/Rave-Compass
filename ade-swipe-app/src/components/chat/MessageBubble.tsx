import React from 'react';
import { View, Text, TouchableOpacity, Image, Pressable } from 'react-native';
import { ChatMessage } from '@/utils/types';
import { colors } from '@/theme/tokens';
import { formatDistanceToNow } from 'date-fns';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  onLongPress?: () => void;
  onImagePress?: (url: string) => void;
}

export function MessageBubble({ message, isOwn, onLongPress, onImagePress }: MessageBubbleProps) {
  const timeAgo = formatDistanceToNow(new Date(message.createdAt), { addSuffix: true });

  const renderContent = () => {
    switch (message.messageType) {
      case 'IMAGE':
        return (
          <View>
            {message.attachmentUrl && (
              <Pressable onPress={() => onImagePress?.(message.attachmentUrl!)}>
                <Image
                  source={{ uri: message.attachmentUrl }}
                  style={{
                    width: 200,
                    height: 200,
                    borderRadius: 8,
                    marginBottom: 4,
                  }}
                  resizeMode="cover"
                />
              </Pressable>
            )}
            {message.content && message.content !== message.attachmentUrl && (
              <Text style={{ color: isOwn ? 'white' : colors.text.primary, fontSize: 14 }}>
                {message.content}
              </Text>
            )}
          </View>
        );

      case 'FILE':
        return (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>📎</Text>
            <View>
              <Text style={{ color: isOwn ? 'white' : colors.text.primary, fontSize: 14 }}>
                {message.content}
              </Text>
              {message.attachmentUrl && (
                <TouchableOpacity
                  onPress={() => {
                    // TODO: Handle file download/preview
                    console.log('Open file:', message.attachmentUrl);
                  }}
                >
                  <Text style={{ color: colors.accent.techno, fontSize: 12, textDecorationLine: 'underline' }}>
                    Download
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );

      case 'AUDIO':
        return (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>🎵</Text>
            <View>
              <Text style={{ color: isOwn ? 'white' : colors.text.primary, fontSize: 14 }}>
                {message.content}
              </Text>
              {message.attachmentUrl && (
                <TouchableOpacity
                  onPress={() => {
                    // TODO: Handle audio playback
                    console.log('Play audio:', message.attachmentUrl);
                  }}
                >
                  <Text style={{ color: colors.accent.techno, fontSize: 12 }}>
                    Play
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );

      case 'TEXT':
      default:
        return (
          <Text style={{ color: isOwn ? 'white' : colors.text.primary, fontSize: 14 }}>
            {message.content}
          </Text>
        );
    }
  };

  const getStatusIcon = () => {
    if (!isOwn) return null;
    
    switch (message.status) {
      case 'SENT':
        return <Text style={{ color: colors.text.dim, fontSize: 12 }}>✓</Text>;
      case 'DELIVERED':
        return <Text style={{ color: colors.text.dim, fontSize: 12 }}>✓✓</Text>;
      case 'READ':
        return <Text style={{ color: colors.accent.techno, fontSize: 12 }}>✓✓</Text>;
      default:
        return null;
    }
  };

  return (
    <View
      style={{
        alignSelf: isOwn ? 'flex-end' : 'flex-start',
        maxWidth: '80%',
        marginVertical: 4,
      }}
    >
      <Pressable
        onLongPress={onLongPress}
        style={{
          backgroundColor: isOwn ? colors.accent.techno : colors.bg[1],
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 16,
          borderBottomRightRadius: isOwn ? 4 : 16,
          borderBottomLeftRadius: isOwn ? 16 : 4,
        }}
      >
        {renderContent()}
      </Pressable>
      
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: isOwn ? 'flex-end' : 'flex-start',
          marginTop: 2,
          marginHorizontal: 4,
        }}
      >
        <Text style={{ color: colors.text.dim, fontSize: 10, marginRight: 4 }}>
          {timeAgo}
        </Text>
        {getStatusIcon()}
      </View>
    </View>
  );
}