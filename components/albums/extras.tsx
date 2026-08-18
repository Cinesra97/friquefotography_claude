import type { ReactNode } from 'react';

import { Italy2026Intro, Italy2026Support } from './Italy2026';

/**
 * Some albums carry bespoke sections above or below their photographs on the
 * live site. Register them here by slug; albums without an entry simply render
 * the gallery. See README.md.
 */
export const albumExtras: Record<string, { intro?: ReactNode; outro?: ReactNode }> = {
  'italy-2026': {
    intro: <Italy2026Intro />,
    outro: <Italy2026Support />,
  },
};
