import { Clock, Instagram, MapPin, MessageCircle, Music2 } from 'lucide-react';
import { BUSINESS } from '../../config/business';

export function ContactSection() {
  return (
    <section id="contact" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#131829] via-[#0c101b] to-[#1a0f18] p-8 sm:p-12">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-rose-400">Get In Touch</span>
              <h2 className="mt-2 text-3xl font-black text-white sm:text-4xl">Ready to Play?</h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                Need a custom event setup, multi-console tournament package, or quick availability check in Selangor &amp; KL? Reach us directly on WhatsApp or follow our socials.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={BUSINESS.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-5 w-5" />
                  Chat on WhatsApp ({BUSINESS.whatsappDisplay})
                </a>
                <a
                  href="#booking"
                  className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Go to Booking Form
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <MapPin className="h-5 w-5 text-rose-400" />
                <div className="mt-3 text-sm font-bold text-white">Pickup Location</div>
                <div className="mt-1 text-xs text-slate-300">{BUSINESS.location}</div>
                <div className="mt-1 text-[11px] font-semibold text-blue-400">{BUSINESS.coverageText}</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <Clock className="h-5 w-5 text-blue-400" />
                <div className="mt-3 text-sm font-bold text-white">Operating Hours</div>
                <div className="mt-1 text-xs text-slate-300">{BUSINESS.operatingHours}</div>
                <div className="mt-1 text-[11px] text-slate-400">Fast WhatsApp response</div>
              </div>

              <a
                href={BUSINESS.tiktokUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-rose-500/40"
              >
                <Music2 className="h-5 w-5 text-rose-400" />
                <div className="mt-3 text-sm font-bold text-white">TikTok</div>
                <div className="mt-1 text-xs text-slate-300">{BUSINESS.tiktokHandle}</div>
              </a>

              <a
                href={BUSINESS.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-blue-500/40"
              >
                <Instagram className="h-5 w-5 text-blue-400" />
                <div className="mt-3 text-sm font-bold text-white">Instagram</div>
                <div className="mt-1 text-xs text-slate-300">{BUSINESS.instagramHandle}</div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
