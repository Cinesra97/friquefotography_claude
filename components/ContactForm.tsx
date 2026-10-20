'use client';

import { useId, useState } from 'react';

import styles from './ContactForm.module.css';

type Status = 'idle' | 'submitting' | 'ok' | 'error';

interface Props {
  /** The About page's form adds a phone field and a newsletter opt-in. */
  variant?: 'contact' | 'work-together';
  submitLabel?: string;
  /** The live About form centres its button; Contact left-aligns it. */
  submitAlign?: 'start' | 'center';
}

/**
 * Contact form.
 *
 * Squarespace handled submissions on its own servers, which cannot be reused
 * here. This posts to /api/contact, which forwards to whatever provider is set
 * via CONTACT_ENDPOINT. See README.md.
 */
export default function ContactForm({ variant = 'contact', submitLabel = 'Send', submitAlign = 'start' }: Props) {
  const id = useId();
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const extended = variant === 'work-together';

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());

    setStatus('submitting');
    setMessage('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { message?: string };
      if (response.ok) {
        setStatus('ok');
        setMessage(data.message ?? 'Thank you — your message has been sent.');
        form.reset();
      } else {
        setStatus('error');
        setMessage(data.message ?? 'Message could not be sent.');
      }
    } catch {
      setStatus('error');
      setMessage('Message could not be sent.');
    }
  }

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <div className={styles.fieldList}>
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Name</legend>
          <div className={styles.row}>
            <div>
              <label className={styles.label} htmlFor={`${id}-fname`}>
                First Name <span className={styles.optional}>(required)</span>
              </label>
              <input
                className={styles.input}
                id={`${id}-fname`}
                name="firstName"
                type="text"
                autoComplete="given-name"
                required
              />
            </div>
            <div>
              <label className={styles.label} htmlFor={`${id}-lname`}>
                Last Name <span className={styles.optional}>(required)</span>
              </label>
              <input
                className={styles.input}
                id={`${id}-lname`}
                name="lastName"
                type="text"
                autoComplete="family-name"
                required
              />
            </div>
          </div>
        </fieldset>

        <div>
          <label className={styles.label} htmlFor={`${id}-email`}>
            Email <span className={styles.optional}>(required)</span>
          </label>
          <input
            className={styles.input}
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </div>

        {extended ? (
          <>
            <div className={styles.checkboxRow}>
              <input className={styles.checkbox} id={`${id}-news`} name="newsletter" type="checkbox" />
              <label htmlFor={`${id}-news`}>Sign up for news and updates</label>
            </div>
            <div>
              <label className={styles.label} htmlFor={`${id}-phone`}>
                Phone
              </label>
              <input
                className={styles.input}
                id={`${id}-phone`}
                name="phone"
                type="tel"
                autoComplete="tel"
              />
            </div>
          </>
        ) : null}

        <div>
          <label className={styles.label} htmlFor={`${id}-message`}>
            Message <span className={styles.optional}>(required)</span>
          </label>
          <textarea className={styles.textarea} id={`${id}-message`} name="message" required />
        </div>
      </div>

      <div className={`${styles.submitRow} ${submitAlign === 'center' ? styles.submitCenter : ''}`}>
        <button type="submit" className={`btn-primary ${styles.submit}`} disabled={status === 'submitting'}>
          {status === 'submitting' ? 'Sending…' : submitLabel}
        </button>
      </div>

      {message ? (
        <p className={styles.status} role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
