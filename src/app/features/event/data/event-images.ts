export interface EventImage {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
}

export const DEFAULT_EVENT_LOGO = '/images/mug.svg' as const;

export const EVENT_IMAGES: readonly EventImage[] = [
  {
    id: 'mtgCommander',
    src: '/images/mtgCommander.svg',
    alt: 'Torneo de Magic formato Commander',
  },
  {
    id: 'mtgStandard',
    src: '/images/mtgStandard.svg',
    alt: 'Torneo de Magic formato Standard',
  },
  {
    id: 'pokemonAcademic',
    src: '/images/pokemonAcademic.svg',
    alt: 'Actividad de academia Pokémon',
  },
  {
    id: 'pokemonLogo',
    src: '/images/pokemonLogo.svg',
    alt: 'Evento de Pokémon',
  },
];
