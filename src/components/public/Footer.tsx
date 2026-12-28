import { Link } from 'react-router-dom';
import { BUSINESS } from '../../config/business';
import { Logo } from '../common/Logo';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#05070c] py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
        <Logo />
        <div className="text-center text-xs text-slate-400 sm:text-left">
          <p className="font-medium text-slate-300">
            {BUSINESS.name} • {BUSINESS.location}
          </p>
          <p className="mt-1">© {new Date().getFullYear()} {BUSINESS.name}. All rights reserved. Coverage: {BUSINESS.coverageText}.</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-slate-400">
          <a href={BUSINESS.whatsappUrl} target="_blank" rel="noreferrer" className="hover:text-emerald-400">
            WhatsApp
          </a>
          <a href={BUSINESS.instagramUrl} target="_blank" rel="noreferrer" className="hover:text-blue-400">
            Instagram
          </a>
          <a href={BUSINESS.tiktokUrl} target="_blank" rel="noreferrer" className="hover:text-rose-400">
            TikTok
          </a>
          <Link to="/admin" className="hover:text-white">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
