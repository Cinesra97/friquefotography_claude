/** Site-wide content and configuration, taken from the live Squarespace site. */

export const site = {
  name: 'Frique Fotography',
  /** Update this if the site is deployed to a different domain. */
  url: 'https://www.friquefotography.com',
  description:
    'Eden Buenaventura is a NYC based photographer. She loves to travel and photograph wildlife, architecture, human nature, and everything along the way.',
  /** The home page introduction, verbatim from the live site. */
  homeBio:
    'Eden Buenaventura is a NYC based photographer. She loves to travel and photograph wildlife, architecture, human nature, and everything along the way. She is SCUBA certified and likes to capture photographs of a world most people would not get to experience first hand. Other favorite styles include macro & microphotography with her microscope cameras, scenic landscapes, and various ethereal moments.',
  email: 'friquefotography@gmail.com',
  instagram: 'https://www.instagram.com/friquefotography/',
} as const;

export interface NavItem {
  label: string;
  href: string;
}

/** Primary navigation, in the order the live site shows it. */
export const primaryNav: NavItem[] = [
  { label: 'ABOUT', href: '/about' },
  { label: 'GALLERY', href: '/gallery' },
  { label: 'CONTACT', href: '/contact' },
  { label: 'DONATE', href: '/donate' },
];

/** Footer links, shown beneath the social icons. */
export const footerNav: NavItem[] = [
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
];

export const newsletter = {
  heading: 'Frique Fotography',
  body: 'Sign up with your email address to receive news and updates.',
  placeholder: 'Email Address',
  submitLabel: 'Sign Up',
} as const;
