'use client';

import { type FormEvent, type JSX, useState } from 'react';

import { Button, Input, Textarea } from '@components';
import { profileUrls } from '@data';

const API_URL = 'https://messages.completeautomate.com/messages';

export function Contact(): JSX.Element {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setStatus('sending');
    setErrorMessage('');

    try {
      const response = await fetch(API_URL, {
        body: JSON.stringify({
          email: email.trim(),
          message: message.trim(),
          name: name.trim(),
          subject: `Contact form submission from ${name.trim()}`,
        }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      });

      if (response.ok) {
        setStatus('success');
        setName('');
        setEmail('');
        setMessage('');
        return;
      }

      const data = await response.json().catch(() => ({}));
      setStatus('error');
      setErrorMessage(data.error || data.detail || `Error ${response.status}`);
    } catch {
      setStatus('error');
      setErrorMessage('Network error. Please try again.');
    }
  };

  return (
    <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-4xl">
        <div className="rounded-2xl border border-border/60 bg-card/75 p-6 shadow-xl backdrop-blur-xl sm:p-10 lg:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-primary">
            Get In Touch
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            Let&apos;s talk about your next project.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            Whether you have a project in mind or want to discuss React, Python, Kubernetes, or
            cloud architecture, send me a message and I&apos;ll get back to you.
          </p>

          {status === 'success' && (
            <div className="mt-6 rounded-xl border border-green-500/40 bg-green-500/10 px-5 py-4 text-sm text-green-600 dark:text-green-400">
              Message sent successfully! I&apos;ll be in touch soon.
            </div>
          )}

          {status === 'error' && (
            <div className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-4 text-sm text-red-600 dark:text-red-400">
              {errorMessage || 'Something went wrong. Please try again.'}
            </div>
          )}

          <form className="mt-10 grid gap-6" onSubmit={handleSubmit}>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-foreground" htmlFor="name">
                  Name
                </label>
                <Input
                  className="mt-2"
                  disabled={status === 'sending'}
                  id="name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  required
                  type="text"
                  value={name}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground" htmlFor="email">
                  Email
                </label>
                <Input
                  className="mt-2"
                  disabled={status === 'sending'}
                  id="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground" htmlFor="message">
                Message
              </label>
              <Textarea
                className="mt-2"
                disabled={status === 'sending'}
                id="message"
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Tell me about your project or question..."
                required
                rows={5}
                value={message}
              />
            </div>

            <Button className="w-full sm:w-auto" disabled={status === 'sending'} type="submit">
              {status === 'sending' ? 'Sending...' : 'Send Message'}
            </Button>
          </form>

          <hr className="my-10 border-border/40" />

          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                Email
              </h2>
              <a
                className="mt-2 block text-base font-medium text-foreground transition hover:text-primary"
                href={profileUrls.email}
              >
                {profileUrls.emailAddress}
              </a>
            </div>
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                LinkedIn
              </h2>
              <a
                className="mt-2 block text-base font-medium text-foreground transition hover:text-primary"
                href={profileUrls.linkedin}
                rel="noopener noreferrer"
                target="_blank"
              >
                Connect on LinkedIn
              </a>
            </div>
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                GitHub
              </h2>
              <a
                className="mt-2 block text-base font-medium text-foreground transition hover:text-primary"
                href={profileUrls.github}
                rel="noopener noreferrer"
                target="_blank"
              >
                @vimalmenon
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
