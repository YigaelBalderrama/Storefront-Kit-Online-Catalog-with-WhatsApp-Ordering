import { Event } from '../models/event';
export const SPECIAL_EVENTS: readonly Event[] = [
  {
    id: 'magic-prerelease',
    name: 'Magic the gathering',
    format: 'prerelease',
    days: [],
    imageLogo: '/images/mtgLogo.svg',
    description: 'Prerealese',
    image: '/images/mtgLorwyn.svg',
  },
  {
    id: 'pokemon-league',
    name: 'Pokemon',
    format: 'league',
    imageLogo: '/images/pokemonLogo.svg',
    days: ['wednesday'],
    description: 'Liga Pokemon',
    image: '/images/pokemonLeague.svg',
  },
];
