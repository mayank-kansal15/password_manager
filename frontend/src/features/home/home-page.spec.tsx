import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomePage } from './home-page';

describe('HomePage', () => {
  it('should render the application title when rendered', () => {
    render(<HomePage />);

    expect(screen.getByRole('heading', { name: 'Password Manager' })).toBeInTheDocument();
  });
});
