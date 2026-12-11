import { fireEvent, render, screen } from '@testing-library/react';
import RangeStep from './RangeStep';

describe('RangeStep', () => {
  test('renders hero readout and dual thumbs instead of number inputs', () => {
    render(
      <RangeStep
        value={{ min: 18, max: 35 }}
        onChange={jest.fn()}
        minBound={18}
        maxBound={60}
        minLabel="Minimum age"
        maxLabel="Maximum age"
      />
    );

    expect(screen.getByText('18–35')).toBeInTheDocument();
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
    expect(
      screen.getByRole('slider', { name: 'Minimum age' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('slider', { name: 'Maximum age' })
    ).toBeInTheDocument();
  });

  test('arrow keys move the focused thumb without crossing', () => {
    const onChange = jest.fn();
    render(
      <RangeStep
        value={{ min: 20, max: 30 }}
        onChange={onChange}
        minBound={18}
        maxBound={60}
        minLabel="Minimum age"
        maxLabel="Maximum age"
      />
    );

    const minThumb = screen.getByRole('slider', { name: 'Minimum age' });
    fireEvent.keyDown(minThumb, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith({ min: 21, max: 30 });

    onChange.mockClear();
    const maxThumb = screen.getByRole('slider', { name: 'Maximum age' });
    fireEvent.keyDown(maxThumb, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenCalledWith({ min: 20, max: 29 });
  });

  test('formats currency suffix in the hero readout', () => {
    render(
      <RangeStep
        value={{ min: 1000, max: 2200 }}
        onChange={jest.fn()}
        minBound={0}
        maxBound={10000}
        minLabel="Minimum rent"
        maxLabel="Maximum rent"
        suffix="$"
      />
    );

    expect(screen.getByText('$1000–$2200')).toBeInTheDocument();
  });
});
