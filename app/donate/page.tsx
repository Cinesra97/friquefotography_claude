import type { Metadata } from 'next';
import Image from 'next/image';

import DonationForm from '@/components/DonationForm';
import { FluidBlock, FluidSection, SECTION_HEIGHT } from '@/components/FluidSection';

import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Donate',
  description:
    'When you choose to give, you are helping to support independent photography, storytelling, and the continued creation of images that capture the beauty, humor, and wonder of the world around us.',
  alternates: { canonical: '/donate' },
};

export default function DonatePage() {
  return (
    <>
      <FluidSection
        theme="light-bold"
        rows={{ desktop: 8, mobile: 8 }}
        gap={11}
        height={SECTION_HEIGHT.medium}
        first
      >
        <FluidBlock desktop="1/9/9/19" mobile="2/2/9/10">
          <div className={styles.headingBlock}>
            <h1 className={styles.heading}>Donate</h1>
            <p className={styles.intro}>
              When you choose to give, you are helping to support independent photography, storytelling, and the
              continued creation of images that capture the beauty, humor, and wonder of the world around us.
            </p>
          </div>
        </FluidBlock>
      </FluidSection>

      <FluidSection
        theme="black"
        rows={{ desktop: 21, mobile: 10 }}
        gap={11}
        height={SECTION_HEIGHT.small}
        background={
          <Image
            src="/images/donate/donate-background.jpg"
            alt=""
            width={3237}
            height={2250}
            sizes="100vw"
            priority
          />
        }
      >
        <FluidBlock desktop="6/9/18/19" mobile="1/2/11/10">
          <div className={styles.formBlock}>
            <DonationForm />
          </div>
        </FluidBlock>
      </FluidSection>
    </>
  );
}
