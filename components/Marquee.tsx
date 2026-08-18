import { useId } from 'react';

import styles from './Marquee.module.css';

/* Wave geometry measured from the live site's marquee block. */
const HALF_PERIOD = 550;
const CONTROL = 366.85;
const TROUGH = 14.564;
const PEAK = 74.564;
const START = -1100;
const END = 4400;

/** Builds the repeating S-curve the text is set on. */
function wavePath(): string {
  let d = `M${START},${TROUGH}`;
  let x = START;
  let y = TROUGH;
  while (x < END) {
    const nextY = y === TROUGH ? PEAK : TROUGH;
    d += ` S${x + CONTROL},${nextY} ${x + HALF_PERIOD},${nextY}`;
    x += HALF_PERIOD;
    y = nextY;
  }
  return d;
}

interface Props {
  /** Repeated along the wave. */
  text?: string;
  /** Separator between repetitions. */
  separator?: string;
  repeat?: number;
}

export default function Marquee({ text = 'Featured Albums', separator = '*', repeat = 14 }: Props) {
  const pathId = useId().replace(/:/g, '');
  const content = Array.from({ length: repeat }, () => `${text} ${separator} `).join('');

  return (
    <div className={styles.marquee}>
      <svg className={styles.svg} aria-hidden="true" focusable="false">
        <g className={styles.group}>
          <path id={pathId} d={wavePath()} fill="none" stroke="none" />
          <text>
            <textPath className={styles.text} href={`#${pathId}`}>
              {content}
            </textPath>
          </text>
        </g>
      </svg>
      <span className="visually-hidden">Featured Albums</span>
    </div>
  );
}
