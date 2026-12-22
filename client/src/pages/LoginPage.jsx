import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import Alert from '../components/common/Alert.jsx';
import FormField from '../components/common/FormField.jsx';
import PasswordInput from '../components/common/PasswordInput.jsx';
import AuthPageShell from '../features/auth/AuthPageShell.jsx';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { loginSchema } from '../features/auth/validation.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const [visible, setVisible] = useState(false);
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const { acceptSession } = useAuth();
  const { state } = useLocation();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // On success GuestRoute notices the session and moves on to the right page.
  async function onSubmit(values) {
    setBusy(true);
    setApiError('');
    try {
      const { data } = await api.post('/auth/login', values);
      acceptSession(data);
    } catch (error) {
      setApiError(getErrorMessage(error, 'We could not sign you in. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthPageShell
      title="Sign in to InternTrack"
      description="Pick up where you left off."
      footer={<>New to InternTrack? <Link className="link" to="/register">Create an account</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {apiError
          ? <Alert tone="error">{apiError}</Alert>
          : state?.signedOut && <Alert tone="success">You’re signed out.</Alert>}
        <FormField id="login-email" label="Email address" required error={errors.email?.message}>
          {(field) => <input className="input" type="email" autoComplete="email" placeholder="you@example.com" {...field} {...register('email')} />}
        </FormField>
        <FormField id="login-password" label="Password" required error={errors.password?.message}>
          {(field) => <PasswordInput autoComplete="current-password" visible={visible} onToggle={() => setVisible((current) => !current)} {...field} {...register('password')} />}
        </FormField>
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Signing in…</> : 'Sign in'}</button>
      </form>
    </AuthPageShell>
  );
}
