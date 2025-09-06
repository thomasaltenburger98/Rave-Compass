import React from 'react';
import { render } from '@testing-library/react-native';
import { NowPlayingPill } from '@/components/ui/NowPlayingPill';

it('renders title and artist', () => {
  const { getByText } = render(<NowPlayingPill title="Song" artist="Artist" progress={0.5} />);
  expect(getByText('Song')).toBeTruthy();
  expect(getByText('Artist')).toBeTruthy();
});


