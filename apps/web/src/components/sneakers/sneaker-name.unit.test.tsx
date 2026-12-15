import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import {
  collapseRepeatedBrand,
  colorwayRepeatsNickname,
  SneakerName,
  sneakerTitle,
} from '@/components/sneakers/sneaker-name';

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

describe('colorwayRepeatsNickname', () => {
  it('is true when the colorway is the nickname, ignoring case and spacing', () => {
    expect(colorwayRepeatsNickname('PSG Paris Saint-Germain', 'PSG Paris Saint-Germain')).toBe(
      true,
    );
    expect(colorwayRepeatsNickname(' Military  Blue ', 'military blue')).toBe(true);
  });

  it('is false when they differ or there is no nickname', () => {
    expect(colorwayRepeatsNickname('Patta', 'Anniversary Red')).toBe(false);
    expect(colorwayRepeatsNickname(null, 'Bred')).toBe(false);
    expect(colorwayRepeatsNickname('', '')).toBe(false);
  });
});

describe('collapseRepeatedBrand', () => {
  it('drops a brand that opens the label twice', () => {
    expect(collapseRepeatedBrand('Nike Nike Air Max 1/97')).toBe('Nike Air Max 1/97');
    expect(collapseRepeatedBrand('Jordan Jordan 4 Retro')).toBe('Jordan 4 Retro');
    expect(collapseRepeatedBrand('Just Don Just Don Tennis Courtside')).toBe(
      'Just Don Tennis Courtside',
    );
  });

  it('leaves normal labels alone', () => {
    expect(collapseRepeatedBrand('Nike Dunk Low')).toBe('Nike Dunk Low');
    expect(collapseRepeatedBrand('Adidas Samba')).toBe('Adidas Samba');
    expect(collapseRepeatedBrand('Nike')).toBe('Nike');
    expect(collapseRepeatedBrand('')).toBe('');
  });
});
