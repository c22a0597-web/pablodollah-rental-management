import { useState } from 'react';
import { Menu, X, Lock, MessageCircle, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '../common/Logo';
import { BUSINESS } from '../../config/business';
import { useAuth } from '../../contexts/AuthContext';

const NAV_LINKS = [
  { label: 'Home', href: '/#home' },
  { label: 'Personal', href: '/#personal-rental' },
  { label: 'Events', href: '/#event-rental' },
  { label: 'Blog', href: '/blog' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'FAQ', href: '/#faq' },
  { label: 'Contact', href: '/#contact' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#07090f]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="#home" aria-label="Pablodollah Rental Game Home">
          <Logo />
        </a>

        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            to={user ? '/account' : '/login'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/35 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-200 transition hover:bg-blue-500/20"
          >
            <User className="h-3.5 w-3.5" />
            {user ? 'My Invoices & Account' : 'Sign In / Sign Up'}
          </Link>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white"
          >
            <Lock className="h-3.5 w-3.5" />
            Admin
          </Link>
          <a
            href="/#booking"
            className="btn-primary-gradient rounded-lg px-4 py-2 text-sm font-semibold text-white transition"
          >
            Book Now
          </a>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-200 lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#0a0e18] px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5">
            <Link
              to={user ? '/account' : '/login'}
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-500/40 bg-blue-500/15 px-4 py-2.5 text-sm font-semibold text-blue-200"
            >
              <User className="h-4 w-4" />
              {user ? 'My Invoices & Account' : 'Sign In / Sign Up'}
            </Link>
            <a
              href="/#booking"
              onClick={() => setOpen(false)}
              className="btn-primary-gradient rounded-lg px-4 py-2.5 text-center text-sm font-semibold text-white"
            >
              Book Now
            </a>
            <a
              href={BUSINESS.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-300"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp {BUSINESS.whatsappDisplay}
            </a>
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin Portal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
