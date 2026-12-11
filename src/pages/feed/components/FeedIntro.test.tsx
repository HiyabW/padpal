import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import FeedIntro from './FeedIntro';

describe('FeedIntro', () => {
  test('fades in with the two next steps', async () => {
    render(<FeedIntro open onDismiss={jest.fn()} onSetup={jest.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Before you swipe' })).toBeInTheDocument();
    expect(screen.getByText(/cleanliness, guests, smoking, and pets/i)).toBeInTheDocument();
    expect(screen.getByText(/verify your identity/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(document.querySelector('.pp-feed-intro')).toHaveClass('is-entered');
    });
  });

  test('fades out before dismissing', async () => {
    const onDismiss = jest.fn();
    render(<FeedIntro open onDismiss={onDismiss} onSetup={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(onDismiss).not.toHaveBeenCalled();
    await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1));
  });

  test('fades out before opening settings', async () => {
    const onSetup = jest.fn();
    render(<FeedIntro open onDismiss={jest.fn()} onSetup={onSetup} />);

    fireEvent.click(screen.getByRole('button', { name: 'Set this up' }));
    expect(onSetup).not.toHaveBeenCalled();
    await waitFor(() => expect(onSetup).toHaveBeenCalledTimes(1));
  });
});
