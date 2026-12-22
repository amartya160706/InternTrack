import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import AuthPageShell from '../features/auth/AuthPageShell.jsx';
import FieldError from '../components/common/FieldError.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { fieldErrorProps } from '../lib/forms.js';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { registerSchema } from '../features/auth/validation.js';

export default function RegisterPage() {
  useDocumentTitle('Create account');
  const [visible, setVisible] = useState(false);
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const { acceptSession } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  async function onSubmit(values) {
    setBusy(true);
    setApiError('');
    const { confirmPassword, ...payload } = values;
    try {
      const { data } = await api.post('/auth/register', payload);
      acceptSession(data);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error, 'We could not create your account. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthPageShell eyebrow="GET STARTED" title="Create your account" description="Build a clear, calm workspace for your internship search." footer={<>Already have an account? <Link to="/login">Sign in</Link></>}>
      <form className="auth-form auth-form-compact" onSubmit={handleSubmit(onSubmit)} noValidate>
        {apiError && <div className="form-alert" role="alert">{apiError}</div>}
        <label className="field-label" htmlFor="register-name">Full name</label>
        <div className="input-wrap"><UserRound size={17} /><input id="register-name" type="text" autoComplete="name" placeholder="Your name" required {...fieldErrorProps('register-name', errors.name)} {...register('name')} /></div>
        <FieldError fieldId="register-name">{errors.name?.message}</FieldError>

        <label className="field-label" htmlFor="register-email">Email address</label>
        <div className="input-wrap"><Mail size={17} /><input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" required {...fieldErrorProps('register-email', errors.email)} {...register('email')} /></div>
        <FieldError fieldId="register-email">{errors.email?.message}</FieldError>

        <label className="field-label" htmlFor="register-password">Password</label>
        <div className="input-wrap"><LockKeyhole size={17} /><input id="register-password" type={visible ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 10 characters" required {...fieldErrorProps('register-password', errors.password)} {...register('password')} /><button className="input-action" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((current) => !current)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
        <FieldError fieldId="register-password">{errors.password?.message}</FieldError>

        <label className="field-label" htmlFor="register-confirm">Confirm password</label>
        <div className="input-wrap"><LockKeyhole size={17} /><input id="register-confirm" type={visible ? 'text' : 'password'} autoComplete="new-password" placeholder="Re-enter your password" required {...fieldErrorProps('register-confirm', errors.confirmPassword)} {...register('confirmPassword')} /></div>
        <FieldError fieldId="register-confirm">{errors.confirmPassword?.message}</FieldError>
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Creating account…</> : 'Create account'}</button>
      </form>
    </AuthPageShell>
  );
}
