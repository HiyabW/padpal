import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import MatchOverlay from './MatchOverlay';

jest.mock('./preloadImage', () => ({ preloadImages: () => Promise.resolve([true, true]) }));

function renderOverlay(open = true) {
  const onChat = jest.fn();
  const onClose = jest.fn();
  render(
    <MatchOverlay
      open={open}
      currentUser={{ image: '/me.jpg' }}
      matchedUser={{ name: 'Sam', image: '/sam.jpg' }}
      onChat={onChat}
      onClose={onClose}
    />
  );
  return { onChat, onClose };
}

describe('MatchOverlay', () => {
  test('renders nothing while closed', () => {
    renderOverlay(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('announces the match with the partner name', async () => {
    renderOverlay();
    const dialog = screen.getByRole('dialog', { name: "It's a match!" });
    expect(dialog).toHaveAccessibleDescription('You and Sam liked each other.');
    await waitFor(() => expect(dialog.querySelectorAll('.pp-match-overlay__bubble-slot')).toHaveLength(2));
  });

  test('Send a message opens the chat', () => {
    const { onChat } = renderOverlay();
    fireEvent.click(screen.getByRole('button', { name: 'Send a message' }));
    expect(onChat).toHaveBeenCalledTimes(1);
  });

  test('Keep swiping and Escape both close it', () => {
    const { onClose } = renderOverlay();
    fireEvent.click(screen.getByRole('button', { name: 'Keep swiping' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
