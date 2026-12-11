import { fireEvent, render, screen } from '@testing-library/react';
import BirthdayStep from './BirthdayStep';

describe('BirthdayStep', () => {
  test('renders month, day, and year selects', () => {
    render(<BirthdayStep value={null} onChange={jest.fn()} />);

    expect(screen.getByLabelText('Month')).toBeInTheDocument();
    expect(screen.getByLabelText('Day')).toBeInTheDocument();
    expect(screen.getByLabelText('Year')).toBeInTheDocument();
  });

  test('choosing month, day, and year calls onChange with a local Date', () => {
    const onChange = jest.fn();
    render(<BirthdayStep value={null} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '9' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2000' } });

    expect(onChange).toHaveBeenLastCalledWith(expect.any(Date));
    const next = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Date;
    expect(next.getFullYear()).toBe(2000);
    expect(next.getMonth()).toBe(3);
    expect(next.getDate()).toBe(9);
  });

  test('day select includes day options so the day can be changed', () => {
    render(<BirthdayStep value={new Date(2000, 3, 9)} onChange={jest.fn()} />);

    const day = screen.getByLabelText('Day') as HTMLSelectElement;
    expect(day.value).toBe('9');
    expect(Array.from(day.options).some((option) => option.value === '15')).toBe(
      true
    );

    fireEvent.change(day, { target: { value: '15' } });
  });

  test('shows centered enthusiastic age readout when birthday is set', () => {
    render(<BirthdayStep value={new Date(2000, 3, 9)} onChange={jest.fn()} />);

    const age = screen.getByText(/you're \d+! 🎂/i);
    expect(age).toBeInTheDocument();
    expect(age).toHaveClass('pp-birthday__age');
  });
});
