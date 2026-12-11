import { fireEvent, render, screen } from '@testing-library/react';
import MoveInStep from './MoveInStep';

describe('MoveInStep', () => {
  test('renders birthday-style date pill and flexibility select', () => {
    render(
      <MoveInStep
        value={null}
        flexibilityMonths={1}
        onChange={jest.fn()}
        onFlexibilityChange={jest.fn()}
      />
    );

    expect(screen.getByLabelText('Month')).toBeInTheDocument();
    expect(screen.getByLabelText('Day')).toBeInTheDocument();
    expect(screen.getByLabelText('Year')).toBeInTheDocument();
    expect(screen.getByLabelText('Move-in flexibility')).toBeInTheDocument();
  });

  test('choosing a date calls onChange with a local Date', () => {
    const onChange = jest.fn();
    render(
      <MoveInStep
        value={null}
        flexibilityMonths={0}
        onChange={onChange}
        onFlexibilityChange={jest.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2027' } });

    expect(onChange).toHaveBeenLastCalledWith(expect.any(Date));
    const next = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Date;
    expect(next.getFullYear()).toBe(2027);
    expect(next.getMonth()).toBe(5);
    expect(next.getDate()).toBe(1);
  });

  test('changing flexibility calls onFlexibilityChange', () => {
    const onFlexibilityChange = jest.fn();
    render(
      <MoveInStep
        value={new Date(2027, 5, 1)}
        flexibilityMonths={1}
        onChange={jest.fn()}
        onFlexibilityChange={onFlexibilityChange}
      />
    );

    fireEvent.change(screen.getByLabelText('Move-in flexibility'), {
      target: { value: '3' },
    });
    expect(onFlexibilityChange).toHaveBeenCalledWith(3);
  });
});
