'use client';

import { useId, useState } from 'react';

import { site } from '@/data/site';

import styles from './DonationForm.module.css';

const AMOUNTS = ['10.00', '20.00', '30.00', '40.00'] as const;

const FREQUENCIES = [
  { value: 'one-time', label: 'One-Time Donation', suffix: '' },
  { value: 'weekly', label: 'Weekly Donation', suffix: ' per week' },
  { value: 'monthly', label: 'Monthly Donation', suffix: ' per month' },
  { value: 'quarterly', label: 'Quarterly Donation', suffix: ' per quarter' },
  { value: 'annual', label: 'Annual Donation', suffix: ' per year' },
] as const;

const currency = (value: number) => `$${value.toFixed(2)}`;

/**
 * Reproduces the Squarespace donation block's appearance and arithmetic.
 * Taking payment needs a processor (Stripe or similar) that has not been
 * configured — the submit button explains that rather than pretending to work.
 *
 * `card` is the white panel used on /donate; `plain` sits directly on the
 * coloured shape used on the Italy 2026 album page.
 */
export default function DonationForm({ variant = 'card' }: { variant?: 'card' | 'plain' }) {
  const id = useId();
  const [amount, setAmount] = useState<string>('10.00');
  const [custom, setCustom] = useState('');
  const [frequency, setFrequency] = useState<string>('monthly');
  const [coverFee, setCoverFee] = useState(true);
  const [notice, setNotice] = useState(false);

  const isCustom = amount === 'custom';
  const base = isCustom ? Number.parseFloat(custom || '0') || 0 : Number.parseFloat(amount);
  const fee = coverFee ? Math.round(base * 0.03 * 100) / 100 : 0;
  const total = base + fee;
  const selected = FREQUENCIES.find((f) => f.value === frequency) ?? FREQUENCIES[0];

  return (
    <form
      className={variant === 'card' ? styles.card : styles.plain}
      onSubmit={(event) => {
        event.preventDefault();
        setNotice(true);
      }}
    >
      <fieldset className={styles.amounts}>
        <legend className={`visually-hidden ${styles.amountsLegend}`}>Donation amount</legend>
        {AMOUNTS.map((value) => (
          <label className={styles.amount} key={value} htmlFor={`${id}-${value}`}>
            <input
              className={styles.radio}
              id={`${id}-${value}`}
              type="radio"
              name={`${id}-amount`}
              value={value}
              checked={amount === value}
              onChange={() => setAmount(value)}
            />
            {currency(Number.parseFloat(value))}
          </label>
        ))}
        <label className={styles.amount} htmlFor={`${id}-custom`}>
          <input
            className={styles.radio}
            id={`${id}-custom`}
            type="radio"
            name={`${id}-amount`}
            value="custom"
            checked={isCustom}
            onChange={() => setAmount('custom')}
          />
          Custom Amount
        </label>
      </fieldset>

      {isCustom ? (
        <div className={styles.customAmount}>
          <label className="visually-hidden" htmlFor={`${id}-custom-value`}>
            Custom amount in US dollars
          </label>
          <input
            className={styles.customInput}
            id={`${id}-custom-value`}
            type="number"
            min="1"
            step="0.01"
            inputMode="decimal"
            placeholder="Amount"
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
          />
        </div>
      ) : null}

      <label className="visually-hidden" htmlFor={`${id}-frequency`}>
        Donation frequency
      </label>
      <select
        className={styles.select}
        id={`${id}-frequency`}
        value={frequency}
        onChange={(event) => setFrequency(event.target.value)}
      >
        {FREQUENCIES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <label className={styles.feeRow} htmlFor={`${id}-fee`}>
        <input
          className={styles.checkbox}
          id={`${id}-fee`}
          type="checkbox"
          checked={coverFee}
          onChange={(event) => setCoverFee(event.target.checked)}
        />
        Support us by covering the fees we have to pay
      </label>

      <div className={styles.summary}>
        {coverFee ? (
          <div className={styles.summaryRow}>
            <span>3% Cover the Fee</span>
            <span>{currency(fee)}</span>
          </div>
        ) : null}
        <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
          <span>Total{selected.suffix}</span>
          <span>{currency(total)}</span>
        </div>
      </div>

      <button type="submit" className={`btn-primary ${styles.submit}`}>
        Donate
      </button>

      {notice ? (
        <p className={styles.status} role="status">
          Online donations are not connected on this version of the site yet. Please email{' '}
          <a href={`mailto:${site.email}`}>{site.email}</a> to arrange a contribution.
        </p>
      ) : null}
    </form>
  );
}
