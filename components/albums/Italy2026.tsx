import DonationForm from '@/components/DonationForm';
import { FluidBlock, FluidSection, SECTION_HEIGHT } from '@/components/FluidSection';

import styles from './Italy2026.module.css';

const DESTINATIONS = [
  'Rome',
  'Cappuchin monk Monastery',
  'Vatican City',
  'Florence',
  'Tuscany',
  'Chianti Hills',
  'Pisa',
  'Venice',
  'Murano',
  'Burano',
  'Assisi',
  'Sorrento',
  'Capri',
  'Amalfi Coast/Positano',
  'Pompeii/Mount Vesuvius',
];

/** Purple introduction the live site shows above the Italy 2026 photographs. */
export function Italy2026Intro() {
  return (
    <FluidSection theme="light" rows={{ desktop: 21, mobile: 9 }} gap={11} height={SECTION_HEIGHT.small} first>
      <FluidBlock desktop="1/2/3/26" mobile="1/2/5/10">
        <h1 className={styles.title}>Italy 2026</h1>
      </FluidBlock>

      <FluidBlock desktop="3/2/22/26" mobile="5/2/9/10" align="start">
        <div className={`rich-text ${styles.intro}`}>
          <p className="text-large">
            {'“'}
            <a
              href="https://www.insightvacations.com/en-us/tours/best-of-italy?optionId=20"
              target="_blank"
              rel="noopener noreferrer"
            >
              Best of Italy
            </a>
            {'” tour package designed by Insight Vacations including visits to:'}
          </p>
          <ul>
            {DESTINATIONS.map((place) => (
              <li key={place}>{place}</li>
            ))}
          </ul>
        </div>
      </FluidBlock>
    </FluidSection>
  );
}

/** Donation panel the live site shows below the Italy 2026 photographs. */
export function Italy2026Support() {
  return (
    <FluidSection theme="white-bold" rows={{ desktop: 15, mobile: 21 }} gap={11} height={SECTION_HEIGHT.medium}>
      <FluidBlock desktop="1/15/16/26" mobile="8/2/22/10" align="fill" zIndex={3}>
        <div className={styles.shape} aria-hidden="true" />
      </FluidBlock>

      <FluidBlock desktop="5/2/6/8" mobile="1/2/3/10" align="start" zIndex={2}>
        <p className={styles.kicker}>Make an Impact Today</p>
      </FluidBlock>

      <FluidBlock desktop="6/2/11/13" mobile="2/2/8/10" align="start" zIndex={1}>
        <h2 className={styles.supportHeading}>
          Your support fuels progress and brings more photos like these to life.
        </h2>
      </FluidBlock>

      <FluidBlock desktop="4/17/13/24" mobile="10/3/20/9" align="start" zIndex={4}>
        <DonationForm variant="plain" />
      </FluidBlock>
    </FluidSection>
  );
}
