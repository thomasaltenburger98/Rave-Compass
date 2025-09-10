import React from 'react';
import { View } from 'react-native';
import ChatListScreen from '../chat/index';

export default function ChatTab() {
  return (
    <View style={{ flex: 1 }}>
      <ChatListScreen />
    </View>
  );
}