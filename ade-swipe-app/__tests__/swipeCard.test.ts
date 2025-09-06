import { computeSwipeDecision, SWIPE_THRESHOLD } from '@/components/swipe/SwipeCard';

test('computeSwipeDecision returns null within threshold', () => {
  expect(computeSwipeDecision(SWIPE_THRESHOLD - 1)).toBeNull();
  expect(computeSwipeDecision(-(SWIPE_THRESHOLD - 1))).toBeNull();
});

test('computeSwipeDecision returns like when over positive threshold', () => {
  expect(computeSwipeDecision(SWIPE_THRESHOLD + 1)).toBe('like');
});

test('computeSwipeDecision returns skip when over negative threshold', () => {
  expect(computeSwipeDecision(-(SWIPE_THRESHOLD + 1))).toBe('skip');
});


