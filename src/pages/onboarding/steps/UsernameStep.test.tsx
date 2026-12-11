import { act, fireEvent, render, screen } from '@testing-library/react';
import { checkUsernameAvailable } from '../../../api/username';
import UsernameStep from './UsernameStep';
import { USERNAME_AVAILABILITY_DEBOUNCE_MS } from './usernameAvailability';

jest.mock('../../../api/username', () => ({
  checkUsernameAvailable: jest.fn(() => Promise.resolve(true)),
}));

const mockedCheck = checkUsernameAvailable as jest.Mock;

describe('UsernameStep', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockedCheck.mockReset();
    mockedCheck.mockResolvedValue(true);
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('shows a visual @ adornment without putting @ into the value', () => {
    const onChange = jest.fn();
    render(<UsernameStep value="" onChange={onChange} />);

    expect(screen.getByText('@')).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toHaveValue('');

    fireEvent.change(screen.getByLabelText('Username'), {
      target: { value: '@Ada_1!' },
    });
    expect(onChange).toHaveBeenCalledWith('ada_1');
  });

  test('debounces availability and shows free after idle', async () => {
    mockedCheck.mockResolvedValue(true);
    render(<UsernameStep value="ada_l" onChange={jest.fn()} />);

    expect(mockedCheck).not.toHaveBeenCalled();
    expect(screen.getByText('Checking…')).toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(USERNAME_AVAILABILITY_DEBOUNCE_MS);
      await Promise.resolve();
    });

    expect(mockedCheck).toHaveBeenCalledWith('ada_l');
    expect(screen.getByText('Username is free')).toBeInTheDocument();
  });

  test('shows taken when unavailable', async () => {
    mockedCheck.mockResolvedValue(false);
    render(<UsernameStep value="taken_user" onChange={jest.fn()} />);

    await act(async () => {
      jest.advanceTimersByTime(USERNAME_AVAILABILITY_DEBOUNCE_MS);
      await Promise.resolve();
    });

    expect(screen.getByText('Username is taken')).toBeInTheDocument();
  });
});
