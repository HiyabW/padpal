import React from 'react';
import { render, screen } from '@testing-library/react';
import UserCardContent from './UserCardContent';
import type { FeedUser } from '../../../../types/feed';

const baseUser: FeedUser = {
  email: 'jordan@padpal.local',
  name: 'Jordan',
  age: '24',
};

describe('verified badge on the user card', () => {
  test('hides the icon until the person is verified', () => {
    const { rerender } = render(
      <UserCardContent user={baseUser} images={[]} feedOrViewProfile="view profile" />
    );
    expect(screen.getByRole('heading', { name: 'Jordan, 24' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Verified' })).not.toBeInTheDocument();

    rerender(
      <UserCardContent
        user={{ ...baseUser, isVerified: true }}
        images={[]}
        feedOrViewProfile="view profile"
      />
    );
    expect(screen.getByRole('img', { name: 'Verified' })).toBeInTheDocument();
  });
});
