import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import AuthPageShell from '../features/auth/AuthPageShell.jsx';
import FieldError from '../components/common/FieldError.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { fieldErrorProps } from '../lib/forms.js';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { loginSchema } from '../features/auth/validation.js';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const [visible, setVisible] = useState(false);
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const { acceptSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values) {
    setBusy(true);
    setApiError('');
    try {
      const { data } = await api.post('/auth/login', values);
      acceptSession(data);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error, 'We could not sign you in. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthPageShell eyebrow="WELCOME BACK" title="Sign in to InternTrack" description="Pick up where you left off and keep your search moving." footer={<>New to InternTrack? <Link to="/register">Create an account</Link></>}>
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {apiError && <div className="form-alert" role="alert">{apiError}</div>}
        <label className="field-label" htmlFor="login-email">Email address</label>
        <div className="input-wrap"><Mail size={17} /><input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" required {...fieldErrorProps('login-email', errors.email)} {...register('email')} /></div>
        <FieldError fieldId="login-email">{errors.email?.message}</FieldError>

        <label className="field-label" htmlFor="login-password">Password</label>
        <div className="input-wrap"><LockKeyhole size={17} /><input id="login-password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required {...fieldErrorProps('login-password', errors.password)} {...register('password')} /><button className="input-action" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((current) => !current)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
        <FieldError fieldId="login-password">{errors.password?.message}</FieldError>
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Signing in…</> : 'Sign in'}</button>
      </form>
    </AuthPageShell>
  );
}
