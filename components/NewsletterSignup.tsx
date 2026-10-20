'use client';

import { useId, useState } from 'react';

import { newsletter } from '@/data/site';

import styles from './NewsletterSignup.module.css';

type Status = 'idle' | 'submitting' | 'ok' | 'error';

/**
 * Newsletter sign-up.
 *
 * The Squarespace form endpoint cannot be reused off-platform, so this posts to
 * /api/newsletter, which forwards to whatever provider is configured through the
 * NEWSLETTER_ENDPOINT environment variable. With nothing configured the API
 * replies 501 and the message below is shown. See README.md.
 */
export default function NewsletterSignup() {
  const inputId = useId();
  const statusId = useId();
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get('email');

    setStatus('submitting');
    setMessage('');

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { message?: string };
      if (response.ok) {
        setStatus('ok');
        setMessage(data.message ?? 'Thank you for signing up.');
        form.reset();
      } else {
        setStatus('error');
        setMessage(data.message ?? 'Sign-up is not available right now.');
      }
    } catch {
      setStatus('error');
      setMessage('Sign-up is not available right now.');
    }
  }

  return (
    <div className={styles.wrapper}>
      <p className={styles.body}>{newsletter.body}</p>
      <form className={styles.form} onSubmit={onSubmit} noValidate={false}>
        <div className={styles.field}>
          <label className="visually-hidden" htmlFor={inputId}>
            Email Address
          </label>
          <input
            id={inputId}
            className={styles.input}
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder={newsletter.placeholder}
            aria-describedby={message ? statusId : undefined}
          />
        </div>
        <button type="submit" className={`btn-primary ${styles.button}`} disabled={status === 'submitting'}>
          {status === 'submitting' ? 'Signing Up…' : newsletter.submitLabel}
        </button>
      </form>
      {message ? (
        <p id={statusId} className={styles.status} role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
