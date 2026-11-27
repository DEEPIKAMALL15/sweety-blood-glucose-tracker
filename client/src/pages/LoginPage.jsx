import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthFormLayout from '../components/AuthFormLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const errors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleFillDemo() {
    setEmail('demo@sweety.com');
    setPassword('Demo1234!');
    setFieldErrors({});
    setServerError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        'Unable to sign in. Please try again.';
      setServerError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFormLayout
      title="Sign in"
      subtitle="Access your personal blood glucose logbook."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-700"
          >
            Create one
          </Link>
        </>
      }
    >
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-neutral-800"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-stone-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-rose-700">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-neutral-800"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-stone-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-rose-700">{fieldErrors.password}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-4 pt-4 border-t border-stone-100">
        <button
          type="button"
          onClick={handleFillDemo}
          className="w-full rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 cursor-pointer"
        >
          Fill demo credentials
        </button>
        <p className="mt-2 text-center text-xs text-stone-500">
          Demo account: demo@sweety.com / Demo1234!
        </p>
      </div>
    </AuthFormLayout>
  );
}
