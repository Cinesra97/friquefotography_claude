import type { Metadata } from 'next';
import Link from 'next/link';

import { FluidBlock, FluidSection } from '@/components/FluidSection';

import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Photography copyright, usage and privacy policy for Frique Fotography — how the photographs on this site may and may not be used.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <FluidSection theme="light-bold" rows={{ desktop: 62, mobile: 31 }} gap={11} height={10} first>
      <FluidBlock desktop="3/7/63/21" mobile="2/2/32/10" align="start">
        <div className={`rich-text ${styles.policy}`}>
          <h1>Photography Copyright, Usage &amp; Privacy Policy</h1>

          <h2>Copyright Notice</h2>
          <p>
            All photographs, images, graphics, and visual content displayed on this website are the exclusive
            property of <strong>Frique Fotography</strong> unless otherwise stated.
          </p>
          <p>
            All rights are reserved. No photograph or image from this website may be copied, downloaded,
            reproduced, altered, distributed, published, sold, licensed, displayed, or otherwise used without
            prior written permission from <strong>Frique Fotography</strong>, except as expressly allowed below.
          </p>
          <p>
            Unauthorized use of any image may violate copyright, trademark, privacy, publicity, and other
            applicable laws.
          </p>

          <h2>Commercial Use</h2>
          <p>
            Commercial use of any photograph from this website is strictly prohibited without prior written
            permission.
          </p>
          <p>Commercial use includes, but is not limited to:</p>
          <ul>
            <li>Advertising or marketing</li>
            <li>Product packaging or promotion</li>
            <li>Business websites or social media</li>
            <li>Paid publications</li>
            <li>Merchandise</li>
            <li>Print or digital campaigns</li>
            <li>Use by brands, companies, organizations, or influencers for promotional purposes</li>
            <li>Resale, licensing, or redistribution</li>
          </ul>
          <p>
            To request permission for commercial use, licensing, or image purchase, please contact{' '}
            <strong>Frique Fotography</strong> before using the image.
          </p>

          <h2>Editorial Use</h2>
          <p>
            Photographs may not be used for editorial purposes without proper attribution and, where required,
            prior permission.
          </p>
          <p>Approved editorial use must include clear photo credit in the following format:</p>
          <p>
            <strong>Photo by Frique Fotography</strong>
          </p>
          <p>When used online, credit should include a link back to this website whenever possible.</p>
          <p>
            Editorial use includes use in articles, blogs, news stories, educational materials, commentary, or
            other non-commercial publications. Editorial use does not include advertising, promotion,
            sponsorships, product marketing, or endorsement.
          </p>

          <h2>Personal Use</h2>
          <p>Visitors may view photographs on this website for personal, non-commercial enjoyment only.</p>
          <p>
            Downloading, screenshotting, saving, reposting, printing, editing, or sharing images elsewhere is not
            permitted without written permission, unless specifically authorized by{' '}
            <strong>Frique Fotography</strong>.
          </p>

          <h2>Social Media Sharing</h2>
          <p>Images from this website may not be reposted to social media without permission.</p>
          <p>
            If permission is granted, the image must remain unaltered, any watermark must remain visible, and
            credit must be clearly provided as:
          </p>
          <p>
            <strong>Photo by Frique Fotography</strong>
          </p>
          <p>
            Tagging or linking to <strong>Frique Fotography</strong> is required where possible.
          </p>

          <h2>No Alteration or AI Use</h2>
          <p>
            Photographs may not be edited, cropped, filtered, manipulated, used in collages, incorporated into
            other artwork, or used to train, develop, or generate artificial intelligence models or
            image-generation systems without prior written permission.
          </p>

          <h2>Watermarks</h2>
          <p>
            Any watermark, copyright notice, logo, metadata, or credit attached to an image may not be removed,
            obscured, altered, or cropped out.
          </p>

          <h2>Requests for Permission</h2>
          <p>
            To request permission to use, license, publish, or purchase an image, please visit the website’s
            contact page and submit a request here: <Link href="/contact">Contact Frique Fotography</Link>.
          </p>
          <p>
            Please include the image you are requesting to use, the intended use, where it will appear, whether
            it is commercial or editorial, and the expected duration of use.
          </p>

          <h2>Contact</h2>
          <p>
            For questions about this policy, image usage, licensing, or privacy, please contact using the contact
            page.
          </p>

          <h2>Last Updated</h2>
          <p>
            <strong>[April 23, 2026]</strong>
          </p>
        </div>
      </FluidBlock>
    </FluidSection>
  );
}

