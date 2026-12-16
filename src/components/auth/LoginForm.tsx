'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef } from 'react';
import { loginAction, type FormState } from '@/app/(auth)/actions';
import { Field } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { FormAlert } from './FormAlert';

const EMAIL_KEY = 'somer-email';

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(loginAction, {});
  const form = useRef<HTMLFormElement>(null);
  // The email is kept on this device only, so the next sign-in starts at the password.
  useEffect(() => {
    const f = form.current;
    const saved = localStorage.getItem(EMAIL_KEY);
    if (!f || !saved || state.fields?.email) return;
    const email = f.elements.namedItem('email') as HTMLInputElement;
    email.value = saved;
    (f.elements.namedItem('password') as HTMLInputElement).focus();
  }, [state.fields?.email]);
  const remember = () => {
    const f = form.current!;
    const on = (f.elements.namedItem('remember') as HTMLInputElement).checked;
    const email = (f.elements.namedItem('email') as HTMLInputElement).value.trim();
    if (on && email) localStorage.setItem(EMAIL_KEY, email);
    else localStorage.removeItem(EMAIL_KEY);
  };
  return (
    <form ref={form} action={action} onSubmit={remember} className="space-y-4" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="next" value={next ?? '/'} />
      <Field label="Email" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={state.fields?.email} error={state.fieldErrors?.email} autoFocus />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required error={state.fieldErrors?.password} />
      <div className="flex items-center justify-between gap-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" name="remember" defaultChecked className="h-5 w-5 accent-[var(--color-sea-deep)]" />
          Remember me
        </label>
        <Link href="/forgot-password" className="link text-sm">
          Forgot your password?
        </Link>
      </div>
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingText="Signing in">
        Sign in
      </SubmitButton>
    </form>
  );
}
