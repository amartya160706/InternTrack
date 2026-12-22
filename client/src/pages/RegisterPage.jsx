import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import Alert from '../components/common/Alert.jsx';
import FormField from '../components/common/FormField.jsx';
import PasswordInput from '../components/common/PasswordInput.jsx';
import AuthPageShell from '../features/auth/AuthPageShell.jsx';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { registerSchema } from '../features/auth/validation.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function RegisterPage() {
  useDocumentTitle('Create account');
  const [visible, setVisible] = useState(false);
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const { acceptSession } = useAuth();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  // On success GuestRoute notices the session and opens the dashboard.
  async function onSubmit(values) {
    setBusy(true);
    setApiError('');
    const { confirmPassword, ...payload } = values;
    try {
      const { data } = await api.post('/auth/register', payload);
      acceptSession(data);
    } catch (error) {
      setApiError(getErrorMessage(error, 'We could not create your account. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthPageShell
      title="Create your account"
      description="Start tracking your applications in one place."
      footer={<>Already have an account? <Link className="link" to="/login">Sign in</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {apiError && <Alert tone="error">{apiError}</Alert>}
        <FormField id="register-name" label="Full name" required error={errors.name?.message}>
          {(field) => <input className="input" type="text" autoComplete="name" {...field} {...register('name')} />}
        </FormField>
        <FormField id="register-email" label="Email address" required error={errors.email?.message}>
          {(field) => <input className="input" type="email" autoComplete="email" placeholder="you@example.com" {...field} {...register('email')} />}
        </FormField>
        <FormField id="register-password" label="Password" required hint="At least 10 characters." error={errors.password?.message}>
          {(field) => <PasswordInput autoComplete="new-password" visible={visible} onToggle={() => setVisible((current) => !current)} {...field} {...register('password')} />}
        </FormField>
        <FormField id="register-confirm" label="Confirm password" required error={errors.confirmPassword?.message}>
          {(field) => <PasswordInput autoComplete="new-password" visible={visible} {...field} {...register('confirmPassword')} />}
        </FormField>
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Creating account…</> : 'Create account'}</button>
      </form>
    </AuthPageShell>
  );
}
