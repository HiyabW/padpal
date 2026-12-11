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
  {
    id: 'green-flag',
    emoji: '✨',
    prompt: 'A green flag in a roommate is...',
    required: false,
  },
  {
    id: 'always-share',
    emoji: '🍜',
    prompt: 'I will always share...',
    required: false,
  },
];

describe('PromptStep', () => {
  test('opens answer sheet when a question is selected', () => {
    render(
      <PromptStep
        catalog={catalog}
        answers={{}}
        onChange={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole('option', { name: /hear me out/i }));
    expect(screen.getByRole('dialog', { name: /your answer/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Your answer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  });

  test('submit commits the answer and closes the sheet', () => {
    const onChange = jest.fn();
    render(
      <PromptStep
        catalog={catalog}
        answers={{}}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('option', { name: /vibe i want at home/i }));
    fireEvent.change(screen.getByPlaceholderText('Your answer'), {
      target: { value: 'quiet mornings' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onChange).toHaveBeenCalledWith({
      'home-vibe': 'quiet mornings',
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('back closes the sheet without submitting', () => {
    const onChange = jest.fn();
    render(
      <PromptStep
        catalog={catalog}
        answers={{}}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('option', { name: /hear me out/i }));
    fireEvent.change(screen.getByPlaceholderText('Your answer'), {
      target: { value: 'draft only' },
    });
    fireEvent.click(screen.getByLabelText('Back to questions'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('allows answering up to three questions and locks the rest', () => {
    const onChange = jest.fn();
    const answers = {
      'hear-me-out': 'pineapple',
      'home-vibe': 'cozy',
      'green-flag': 'dishes',
    };

    render(
      <PromptStep catalog={catalog} answers={answers} onChange={onChange} />
    );

    expect(
      screen.getByRole('option', { name: /i will always share/i })
    ).toBeDisabled();

    fireEvent.click(screen.getByRole('option', { name: /hear me out/i }));
    expect(screen.getByDisplayValue('pineapple')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear answer' }));

    expect(onChange).toHaveBeenCalledWith({
      'home-vibe': 'cozy',
      'green-flag': 'dishes',
    });
  });
});
