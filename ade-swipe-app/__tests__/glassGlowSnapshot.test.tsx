import React from 'react';
import renderer from 'react-test-renderer';
jest.mock('expo-blur', () => ({ BlurView: (props: any) => null }));
import { GlassCard } from '@/components/ui/GlassCard';
import { Glow } from '@/components/ui/Glow';
import { View, Text } from 'react-native';

it('GlassCard snapshot', () => {
  const tree = renderer.create(
    <GlassCard>
      <Text>Content</Text>
    </GlassCard>
  ).toJSON();
  expect(tree).toMatchSnapshot();
});

it('Glow snapshot', () => {
  const tree = renderer.create(
    <Glow>
      <View />
    </Glow>
  ).toJSON();
  expect(tree).toMatchSnapshot();
});


