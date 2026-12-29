import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from '../components/common/Logo';

export function CustomerAuthPage({ defaultMode = 'signin' }: { defaultMode?: 'signin' | 'signup' }) {
  const { user, loading, signInCustomer, signUpCustomer } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signin' | 'signup'>(defaultMode);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!loading && user) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    if (mode === 'signin') {
      const res = await signInCustomer(email, password);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      navigate('/account', { replace: true });
    } else {
      if (fullName.trim().length < 2) {
        setSubmitting(false);
        setError('Sila masukkan nama penuh anda.');
        return;
      }
      if (password.length < 6) {
        setSubmitting(false);
        setError('Kata laluan mesti sekurang-kurangnya 6 aksara.');
        return;
      }
      const res = await signUpCustomer({ email, password, fullName, phone });
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.needsConfirmation) {
        setInfo(
          'Akaun berjaya didaftarkan! Sila semak emel anda untuk sahkan akaun, kemudian log masuk untuk melihat tempahan, invoice & receipt PDF anda.'
        );
        setMode('signin');
      } else {
        navigate('/account', { replace: true });
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#07090f] px-4 py-12 text-white gaming-grid-bg">
      <div className="pointer-events-none fixed left-1/4 top-1/4 h-72 w-72 rounded-full bg-rose-600/15 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-blue-600/15 blur-[120px]" />

      <div className="relative w-full max-w-md rounded-3xl border border-white/15 bg-[#0c101b]/95 p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center text-center">
          <Link to="/">
            <Logo />
          </Link>
          <h1 className="mt-5 text-2xl font-black text-white">
            {mode === 'signin' ? 'Log Masuk Akaun' : 'Daftar Akaun Pelanggan'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Akses sejarah tempahan, Quotation, Invoice &amp; Receipt PDF anda di satu tempat.
          </p>
        </div>

        {/* Toggle */}
        <div className="mt-6 grid grid-cols-2 rounded-xl border border-white/10 bg-[#07090f] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'signin' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" /> Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'signup' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" /> Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Nama Penuh *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="cth: Ahmad Daniel"
                  className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">No. Telefon (WhatsApp) *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="cth: 0123456789"
                  className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Emel *</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Kata Laluan *</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 aksara"
              className="w-full rounded-xl border border-white/15 bg-[#07090f] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-medium text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{info}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary-gradient flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses...
              </>
            ) : mode === 'signin' ? (
              'Log Masuk'
            ) : (
              'Daftar Akaun'
            )}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-slate-400">
          <Link to="/" className="inline-flex items-center gap-1 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Laman Utama
          </Link>
          <Link to="/admin/login" className="hover:text-rose-300">
            Log Masuk Admin →
          </Link>
        </div>
      </div>
    </div>
  );
}
