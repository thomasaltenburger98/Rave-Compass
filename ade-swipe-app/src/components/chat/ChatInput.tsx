import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  TextInput, 
  TouchableOpacity, 
  Text, 
  Alert,
  ActionSheetIOS,
  Platform 
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '@/theme/tokens';
import { MessageType } from '@/utils/types';

interface ChatInputProps {
  onSendText: (text: string) => void;
  onSendFile: (file: any, messageType: MessageType) => void;
  onTyping: () => void;
  onStopTyping: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({ 
  onSendText, 
  onSendFile, 
  onTyping, 
  onStopTyping, 
  disabled = false,
  placeholder = "Type a message..." 
}: ChatInputProps) {
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleTextChange = (newText: string) => {
    setText(newText);
    
    // Handle typing indicators
    if (newText.length > 0 && !isTyping) {
      setIsTyping(true);
      onTyping();
    }
    
    // Reset typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      onStopTyping();
    }, 1000);
  };

  const handleSend = () => {
    const trimmedText = text.trim();
    if (trimmedText) {
      onSendText(trimmedText);
      setText('');
      if (isTyping) {
        setIsTyping(false);
        onStopTyping();
      }
    }
  };

  const handleAttachmentPress = () => {
    const options = ['Photo Library', 'Camera', 'Document', 'Cancel'];
    const cancelButtonIndex = 3;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex,
          title: 'Select attachment',
        },
        (buttonIndex) => {
          switch (buttonIndex) {
            case 0:
              pickImage();
              break;
            case 1:
              takePhoto();
              break;
            case 2:
              pickDocument();
              break;
          }
        }
      );
    } else {
      // For Android, you could use a modal or implement similar functionality
      Alert.alert('Select attachment', '', [
        { text: 'Photo Library', onPress: pickImage },
        { text: 'Camera', onPress: takePhoto },
        { text: 'Document', onPress: pickDocument },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        onSendFile({
          uri: asset.uri,
          type: asset.type || 'image',
          name: asset.fileName || 'image.jpg',
          size: asset.fileSize,
        }, 'IMAGE');
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission required', 'Camera permission is needed to take photos');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        onSendFile({
          uri: asset.uri,
          type: asset.type || 'image',
          name: asset.fileName || 'photo.jpg',
          size: asset.fileSize,
        }, 'IMAGE');
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        let messageType: MessageType = 'FILE';
        
        if (asset.mimeType?.startsWith('audio/')) {
          messageType = 'AUDIO';
        } else if (asset.mimeType?.startsWith('image/')) {
          messageType = 'IMAGE';
        }

        onSendFile({
          uri: asset.uri,
          type: asset.mimeType || 'application/octet-stream',
          name: asset.name,
          size: asset.size,
        }, messageType);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <View style={{ 
      flexDirection: 'row', 
      padding: 16, 
      backgroundColor: colors.bg[0],
      alignItems: 'flex-end',
      borderTopWidth: 1,
      borderTopColor: colors.bg[1],
    }}>
      {/* Attachment button */}
      <TouchableOpacity
        onPress={handleAttachmentPress}
        disabled={disabled}
        style={{
          padding: 8,
          marginRight: 8,
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text style={{ fontSize: 24 }}>📎</Text>
      </TouchableOpacity>

      {/* Text input */}
      <TextInput
        value={text}
        onChangeText={handleTextChange}
        placeholder={placeholder}
        placeholderTextColor={colors.accent.techno}
        multiline
        maxLength={1000}
        editable={!disabled}
        style={{
          flex: 1,
          backgroundColor: colors.bg[1],
          color: 'white',
          borderRadius: 20,
          paddingHorizontal: 16,
          paddingVertical: 8,
          maxHeight: 100,
          fontSize: 16,
          opacity: disabled ? 0.5 : 1,
        }}
      />

      {/* Send button */}
      <TouchableOpacity
        onPress={handleSend}
        disabled={disabled || !text.trim()}
        style={{
          padding: 8,
          marginLeft: 8,
          opacity: disabled || !text.trim() ? 0.5 : 1,
        }}
      >
        <Text style={{ 
          color: colors.accent.techno, 
          fontSize: 16, 
          fontWeight: 'bold' 
        }}>
          Send
        </Text>
      </TouchableOpacity>
    </View>
  );
}