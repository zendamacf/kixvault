/** Catalog models often already start with the brand ("Jordan 4 Retro" by "Jordan"). */
function brandPrefixLength(brand: string, model: string): number {
  const b = brand.trim().toLowerCase();
  const m = model.trim().toLowerCase();
  const leading = model.length - model.trimStart().length;

  if (b.length === 0 || !(m === b || m.startsWith(`${b} `))) {
    return 0;
  }

  return leading + b.length;
}

/** "Brand Model" as plain text, without repeating a brand the model already starts with. */
export function sneakerTitle(brand: string, model: string): string {
  return brandPrefixLength(brand, model) > 0 ? model : `${brand} ${model}`;
}

/** The brand (muted) followed by the model, without repeating a brand the model starts with. */
export function SneakerName({ brand, model }: { brand: string; model: string }) {
  const prefix = brandPrefixLength(brand, model);

  if (prefix > 0) {
    return (
      <>
        <span className="font-normal text-muted-foreground">{model.slice(0, prefix)}</span>
        {model.slice(prefix)}
      </>
    );
  }

  return (
    <>
      <span className="font-normal text-muted-foreground">{brand}</span> {model}
    </>
  );
}

/**
 * Catalog pairs get their colorway as their nickname, so showing both prints the same words twice.
 * True when the colorway adds nothing beyond the nickname (ignoring case and extra spaces).
 */
export function colorwayRepeatsNickname(
  nickname: string | null | undefined,
  colorway: string | null | undefined,
): boolean {
  const normalize = (value: string | null | undefined) =>
    (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

  return normalize(nickname) !== '' && normalize(nickname) === normalize(colorway);
}

/**
 * For a pair label the API already joined as "Brand Model" ("Nike Nike Air Max 1/97"): drops the
 * first copy when the label opens with the same words twice. Works for multi-word brands too
 * ("Just Don Just Don Tennis Courtside").
 */
export function collapseRepeatedBrand(label: string): string {
  const words = label.trim().split(/\s+/);

  for (let size = 1; size * 2 < words.length + 1 && size <= 3; size++) {
    const first = words.slice(0, size).join(' ').toLowerCase();
    const second = words
      .slice(size, size * 2)
      .join(' ')
      .toLowerCase();

    if (words.length > size && first === second) {
      return words.slice(size).join(' ');
    }
  }

  return label;
}
