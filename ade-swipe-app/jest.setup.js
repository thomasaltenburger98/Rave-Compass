require('@testing-library/jest-native/extend-expect');

try {
  // Reanimated v3 test setup
  require('react-native-reanimated').setUpTests?.();
} catch {}

// Mock Expo Haptics
jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Medium: 'Medium', Light: 'Light' },
  impactAsync: jest.fn().mockResolvedValue(undefined),
}));

// Skia mock: components as fragments and minimal Skia API
jest.mock('@shopify/react-native-skia', () => {
  const React = require('react');
  const View = (props: any) => React.createElement('View', props);
  const Skia = { Path: { Make: () => ({ addCircle: () => {} }) } };
  const noopComp = View;
  return {
    __esModule: true,
    default: {},
    Canvas: noopComp,
    Rect: noopComp,
    Circle: noopComp,
    Path: noopComp,
    BlurMask: noopComp,
    Paint: noopComp,
    Skia,
  };
});


