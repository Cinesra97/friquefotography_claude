import type { CSSProperties, ReactNode } from 'react';

import styles from './FluidSection.module.css';

export type SectionTheme =
  | 'bright-inverse'
  | 'black'
  | 'black-bold'
  | 'white-bold'
  | 'light'
  | 'light-bold'
  | 'dark'
  | 'dark-bold';

/**
 * Squarespace section heights are a single number: it sets the section's
 * min-height in vh and its vertical padding to a tenth of that in vw.
 * "small" = 33, "medium" = 66, custom sections carry their own value.
 */
export const SECTION_HEIGHT = { small: 33, medium: 66 } as const;

interface SectionProps {
  theme: SectionTheme;
  /** Grid rows, matching the live section. */
  rows: { desktop: number; mobile: number };
  /** Grid gap in px. */
  gap: number;
  /** Section height units — see SECTION_HEIGHT. */
  height: number;
  /**
   * First section on the page. The live site overlays its absolutely
   * positioned header on this section, so the header height counts towards the
   * section's min-height. Here the header sits in normal flow, so subtract it.
   */
  first?: boolean;
  /** Full-bleed section background, rendered behind the grid. */
  background?: ReactNode;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function FluidSection({
  theme,
  rows,
  gap,
  height,
  first = false,
  background,
  className = '',
  style,
  children,
}: SectionProps) {
  const sectionStyle: CSSProperties = {
    ['--gap' as string]: `${gap}px`,
    ['--rows-desktop' as string]: rows.desktop,
    ['--rows-mobile' as string]: rows.mobile,
    ['--section-height' as string]: height,
    minHeight: first ? `max(0px, calc(${height}vh - var(--header-height)))` : `${height}vh`,
    ...style,
  };

  return (
    <section className={`${styles.section} theme-${theme} ${className}`} style={sectionStyle}>
      {background ? <div className={styles.background}>{background}</div> : null}
      <div className={styles.wrapper}>
        <div className={styles.grid}>{children}</div>
      </div>
    </section>
  );
}

interface BlockProps {
  /** `row-start / column-start / row-end / column-end` on the 26-column grid. */
  desktop: string;
  /** Same, on the 10-column mobile grid. */
  mobile: string;
  /** `fill` makes the content occupy the entire grid area (image blocks). */
  align?: 'center' | 'start' | 'fill';
  zIndex?: number;
  className?: string;
  children: ReactNode;
}

const ALIGN = { center: styles.alignCenter, start: styles.alignStart, fill: styles.alignFill } as const;

export function FluidBlock({
  desktop,
  mobile,
  align = 'center',
  zIndex,
  className = '',
  children,
}: BlockProps) {
  return (
    <div
      className={`${styles.block} ${ALIGN[align]} ${className}`}
      style={{
        ['--area-desktop' as string]: desktop,
        ['--area-mobile' as string]: mobile,
        zIndex,
      }}
    >
      {children}
    </div>
  );
}

export { styles as fluidStyles };
