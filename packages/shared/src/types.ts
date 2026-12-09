export const sneakerConditions = ['deadstock', 'lightly_worn', 'worn', 'beat'] as const;
export type SneakerCondition = (typeof sneakerConditions)[number];

export const departureTypes = ['sold', 'donated', 'gifted', 'traded', 'lost', 'other'] as const;
export type DepartureType = (typeof departureTypes)[number];

/** The US size scale a size is in: men's (the default), women's, or youth (grade school). */
export const sizeSystems = ['mens', 'womens', 'youth'] as const;
export type SizeSystem = (typeof sizeSystems)[number];
