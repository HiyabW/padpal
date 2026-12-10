import { fireEvent, render, screen } from '@testing-library/react';
import BirthdayStep from './BirthdayStep';

describe('BirthdayStep', () => {
  test('renders placeholder with native date input inside the pill label', () => {
    render(<BirthdayStep value={null} onChange={jest.fn()} />);

    expect(screen.getByText('MM / DD / YYYY')).toBeInTheDocument();

    const input = screen.getByLabelText('Birthday') as HTMLInputElement;
    expect(input).toHaveAttribute('type', 'date');
    expect(input.className).toContain('pp-onboarding-date__native');
    // Real tap target must be the input (not a proxy button + pointer-events:none).
    expect(input.closest('label')).toHaveClass('pp-onboarding-date');
  });

  test('selecting a date calls onChange with a local Date', () => {
    const onChange = jest.fn();
    render(<BirthdayStep value={null} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Birthday'), {
      target: { value: '2000-04-09' },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    const next = onChange.mock.calls[0][0] as Date;
    expect(next.getFullYear()).toBe(2000);
    expect(next.getMonth()).toBe(3);
    expect(next.getDate()).toBe(9);
  });

  test('shows formatted value and age hint when birthday is set', () => {
    render(<BirthdayStep value={new Date(2000, 3, 9)} onChange={jest.fn()} />);

    expect(screen.getByText('04 / 09 / 2000')).toBeInTheDocument();
    expect(screen.getByText(/you're \d+ years old/i)).toBeInTheDocument();
  });
});
