import { fireEvent, render, screen } from '@testing-library/react';
import PromptStep from './PromptStep';

const catalog = [
  {
    id: 'hear-me-out',
    emoji: '🌶️',
    prompt: 'My biggest hear me out...',
    required: false,
  },
  {
    id: 'home-vibe',
    emoji: '🏠',
    prompt: 'The vibe I want at home is...',
    required: false,
  },
];

describe('PromptStep', () => {
  test('opens answer sheet when a question is selected', () => {
    render(
      <PromptStep
        catalog={catalog}
        selectedId=""
        value=""
        onSelect={jest.fn()}
        onChange={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole('option', { name: /hear me out/i }));
    expect(screen.getByRole('dialog', { name: /your answer/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Your answer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  });

  test('submit commits the answer and closes the sheet', () => {
    const onSelect = jest.fn();
    const onChange = jest.fn();
    render(
      <PromptStep
        catalog={catalog}
        selectedId=""
        value=""
        onSelect={onSelect}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('option', { name: /vibe i want at home/i }));
    fireEvent.change(screen.getByPlaceholderText('Your answer'), {
      target: { value: 'quiet mornings' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSelect).toHaveBeenCalledWith(catalog[1]);
    expect(onChange).toHaveBeenCalledWith('quiet mornings');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('back closes the sheet without submitting', () => {
    const onSelect = jest.fn();
    const onChange = jest.fn();
    render(
      <PromptStep
        catalog={catalog}
        selectedId=""
        value=""
        onSelect={onSelect}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('option', { name: /hear me out/i }));
    fireEvent.change(screen.getByPlaceholderText('Your answer'), {
      target: { value: 'draft only' },
    });
    fireEvent.click(screen.getByLabelText('Back to questions'));

    expect(onSelect).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
