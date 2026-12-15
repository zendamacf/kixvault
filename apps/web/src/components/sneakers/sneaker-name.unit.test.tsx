import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import { SneakerName, sneakerTitle } from '@/components/sneakers/sneaker-name';

afterEach(cleanup);

describe('sneakerTitle', () => {
  it('does not repeat a brand the model already starts with', () => {
    expect(sneakerTitle('Jordan', 'Jordan 4 Retro')).toBe('Jordan 4 Retro');
    expect(sneakerTitle('adidas', 'Adidas Adistar Jellyfish')).toBe('Adidas Adistar Jellyfish');
  });

  it('adds the brand when the model does not include it', () => {
    expect(sneakerTitle('Nike', 'Dunk Low')).toBe('Nike Dunk Low');
  });

  it('only matches a whole word', () => {
    expect(sneakerTitle('New', 'Newton Runner')).toBe('New Newton Runner');
  });
});

describe('SneakerName', () => {
  it('shows the brand once, muted, when the model starts with it', () => {
    const { container } = render(<SneakerName brand="Jordan" model="Jordan 4 Retro" />);

    expect(container.textContent).toBe('Jordan 4 Retro');
    expect(container.querySelectorAll('span')).toHaveLength(1);
  });

  it('shows the brand then the model otherwise', () => {
    const { container } = render(<SneakerName brand="Nike" model="Dunk Low" />);

    expect(container.textContent).toBe('Nike Dunk Low');
  });
});
