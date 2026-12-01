import { CONTACT_DAYS } from '../contact.config';
import { ContactDetails } from '../models/contact';

export const CONTACT_DETAILS: ContactDetails = {
  phone: '+591 75937737',
  address:
    'Zona Sur, Plaza la Kantuta, locales 4 y 5. Centro Comercial San Miguel. La Paz, Bolivia.',
  mapUrl: 'https://maps.app.goo.gl/dVnfbX1mTaxJZExH6',
  social: {
    whatsapp: 'https://wa.me/59175937737',
    facebook: 'https://www.facebook.com/DracarysCoffeeAndGames',
    instagram: 'https://www.instagram.com/dracarys_bo/',
    tiktok: 'https://www.tiktok.com/@dracarys_bo',
    youtube: 'https://www.youtube.com/@dracarysbolivia1085',
  },
  hours: CONTACT_DAYS.map((day) => ({
    day,
    closed: day === 'monday',
    opens: '14:30',
    closes: '22:00',
  })),
};
