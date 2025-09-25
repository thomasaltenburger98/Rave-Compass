import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '@/theme/tokens';

type FilterItem = { id: string; label: string; disabled?: boolean };

interface GenreVibeModalProps {
  visible: boolean;
  onClose: () => void;
  items: FilterItem[];
  selectedItems: string[];
  onToggle: (item: string) => void;
  title: string;
}

export const GenreVibeModal = ({ visible, onClose, items, selectedItems, onToggle, title }: GenreVibeModalProps) => (
  <Modal visible={visible} transparent animationType="fade">
    <TouchableOpacity
      style={{
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
      }}
      activeOpacity={1}
      onPress={onClose}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={(e) => e.stopPropagation()}
        style={{
          backgroundColor: colors.bg[1],
          borderRadius: 20,
          padding: 24,
          width: '100%',
          maxHeight: '70%',
        }}
      >
        <Text style={{
          color: 'white',
          fontSize: 20,
          fontFamily: 'SpaceGrotesk_700Bold',
          marginBottom: 20,
          textAlign: 'center',
        }}>
          {title}
        </Text>

        <ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {items.map((item) => (
              <TouchableOpacity
                key={item.id}
                disabled={item.disabled}
                onPress={() => !item.disabled && onToggle(item.id)}
                style={{
                  backgroundColor: selectedItems.includes(item.id) ? colors.accent.techno : 'rgba(255,255,255,0.1)',
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 20,
                  marginRight: 8,
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: selectedItems.includes(item.id) ? colors.accent.techno : 'rgba(255,255,255,0.2)',
                  opacity: item.disabled ? 0.3 : 1,
                }}
              >
                <Text style={{
                  color: selectedItems.includes(item.id) ? 'white' : 'rgba(255,255,255,0.8)',
                  fontSize: 14,
                  fontFamily: 'Inter_400Regular',
                }}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <TouchableOpacity
          onPress={onClose}
          style={{
            backgroundColor: colors.accent.techno,
            paddingVertical: 12,
            borderRadius: 25,
            marginTop: 20,
            alignItems: 'center',
          }}
        >
          <Text style={{
            color: 'white',
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}>
            Fertig
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>
);