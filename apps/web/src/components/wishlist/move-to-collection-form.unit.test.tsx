import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import { MoveToCollectionForm } from './move-to-collection-form';

afterEach(() => {
  cleanup();
});

describe('MoveToCollectionForm', () => {
  test('starts with the grail size', () => {
    render(<MoveToCollectionForm defaultSize={10.5} onSubmit={async () => {}} />);

    expect((screen.getByLabelText('Size') as HTMLInputElement).value).toBe('10.5');
  });

  test('leaves the size empty when the grail has none', () => {
    render(<MoveToCollectionForm defaultSize={null} onSubmit={async () => {}} />);

    expect((screen.getByLabelText('Size') as HTMLInputElement).value).toBe('');
  });
});
