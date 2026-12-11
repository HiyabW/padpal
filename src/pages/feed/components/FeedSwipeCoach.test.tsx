import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import FeedSwipeCoach from './FeedSwipeCoach';

describe('FeedSwipeCoach', () => {
  test('requires Got it and does not dismiss itself', () => {
    const onDone = jest.fn();
    render(<FeedSwipeCoach open phase="right" onDone={onDone} />);

    expect(screen.getByRole('dialog', { name: 'Swipe to choose' })).toBeInTheDocument();
    expect(
      screen.getByText(/swipe right and let go to match/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/won't choose for you/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
