export interface ImagePreset {
  id: string;
  name: string;
  url: string;
}

export const DEFAULT_AVATARS: ImagePreset[] = [
  {
    id: 'avatar-factory',
    name: 'Fábrica & Producción',
    url: '/assets/business-presets/logos/preset-logo-1.svg'
  },
  {
    id: 'avatar-bakery',
    name: 'Alimentos & Panadería',
    url: '/assets/business-presets/logos/preset-logo-2.svg'
  },
  {
    id: 'avatar-tech',
    name: 'Tecnología & Montaje',
    url: '/assets/business-presets/logos/preset-logo-3.svg'
  },
  {
    id: 'avatar-textile',
    name: 'Textil & Artesanía',
    url: '/assets/business-presets/logos/preset-logo-4.svg'
  },
  {
    id: 'avatar-corp',
    name: 'Comercio & Distribución',
    url: '/assets/business-presets/logos/preset-logo-5.svg'
  }
];

export const DEFAULT_BANNERS: ImagePreset[] = [
  {
    id: 'banner-blueprint',
    name: 'Blueprint Industrial',
    url: '/assets/business-presets/banners/preset-banner-1.svg'
  },
  {
    id: 'banner-artisan',
    name: 'Ámbar Cálido Artesanal',
    url: '/assets/business-presets/banners/preset-banner-2.svg'
  },
  {
    id: 'banner-emerald',
    name: 'Esmeralda Moderno',
    url: '/assets/business-presets/banners/preset-banner-3.svg'
  },
  {
    id: 'banner-indigo',
    name: 'Índigo Corporativo',
    url: '/assets/business-presets/banners/preset-banner-4.svg'
  },
  {
    id: 'banner-violet',
    name: 'Violeta Tecnológico',
    url: '/assets/business-presets/banners/preset-banner-5.svg'
  }
];

export const BUSINESS_CATEGORIES: string[] = [
  'Panadería y Pastelería',
  'Alimentos y Bebidas',
  'Textil y Confección',
  'Carpintería y Muebles',
  'Metalmecánica e Industrial',
  'Química y Farmacéutica',
  'Electrónica y Ensamblaje',
  'Artesanía y Calzado',
  'Comercio y Distribución',
  'Otro'
];

export function getRandomDefaultAvatar(): string {
  const index = Math.floor(Math.random() * DEFAULT_AVATARS.length);
  return DEFAULT_AVATARS[index].url;
}

export function getRandomDefaultBanner(): string {
  const index = Math.floor(Math.random() * DEFAULT_BANNERS.length);
  return DEFAULT_BANNERS[index].url;
}
