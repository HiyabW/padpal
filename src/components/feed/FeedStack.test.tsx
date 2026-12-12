import { render, screen } from '@testing-library/react';
import FeedStack from './FeedStack';
import { getStackRotateOffset, VISIBLE_STACK_DEPTH } from './getStackRotateOffset';

describe('FeedStack', () => {
  test('renders loading slot while loading', () => {
    render(
      <FeedStack
        isLoading
        renderCard={() => null}
        loadingSlot={<div>Loading cards…</div>}
      />
    );
    expect(screen.getByText('Loading cards…')).toBeInTheDocument();
  });

  test('renders empty state when empty', () => {
    render(<FeedStack isEmpty items={[]} renderCard={() => null} />);
    expect(
      screen.getByText(/no more candidates, come back later!/i)
    ).toBeInTheDocument();
  });

  test('renders only the visible stack depth of cards with front meta', () => {
    const items = [1, 2, 3, 4, 5];
    const metas: Array<{ item: number; isFront: boolean; stackIndex: number }> = [];

    render(
      <FeedStack
        items={items}
        renderCard={(item, meta) => {
          metas.push({ item: item as number, isFront: meta.isFront, stackIndex: meta.stackIndex });
          return <div key={String(item)}>card-{item}</div>;
        }}
      />
    );

    expect(screen.getAllByText(/card-/)).toHaveLength(VISIBLE_STACK_DEPTH);
    expect(metas).toHaveLength(VISIBLE_STACK_DEPTH);
    expect(metas[metas.length - 1].isFront).toBe(true);
    expect(metas[metas.length - 1].item).toBe(1);
    expect(metas.map((meta) => meta.item)).toEqual([3, 2, 1]);
  });

  test('puts the first (best-ranked) item in front and drops it to reveal the next', () => {
    const fronts: number[] = [];
    const renderCard = (item: unknown, meta: { isFront: boolean }) => {
      if (meta.isFront) fronts.push(item as number);
      return <div key={String(item)}>card-{String(item)}</div>;
    };

    const { rerender } = render(<FeedStack items={[10, 20, 30]} renderCard={renderCard} />);
    rerender(<FeedStack items={[20, 30]} renderCard={renderCard} />);

    expect(fronts).toEqual([10, 20]);
  });
});

describe('getStackRotateOffset', () => {
  test('returns 0 for the front card', () => {
    expect(getStackRotateOffset(0, true)).toBe(0);
  });
});
