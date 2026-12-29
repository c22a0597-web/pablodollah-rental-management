import { ArrowRight, MapPin, MessageCircle, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { BUSINESS, getFallbackProductImage } from '../../config/business';
import { formatRM } from '../../lib/format';
import type { Product } from '../../types/database';

interface HeroProps {
  products?: Product[];
}

export function Hero({ products = [] }: HeroProps) {
  const ps5 = products.find((p) => p.slug === 'playstation-5');
  const sw = products.find((p) => p.slug === 'nintendo-switch-oled');
  const ps4 = products.find((p) => p.slug === 'playbox-ps4');

  const ps5Img = ps5?.image_url || getFallbackProductImage('playstation-5', 'personal');
  const swImg = sw?.image_url || getFallbackProductImage('nintendo-switch-oled', 'personal');
  const ps4Img = ps4?.image_url || getFallbackProductImage('playbox-ps4', 'personal');

  const ps5Price = ps5 ? `${formatRM(ps5.daily_price).replace('.00', '')}/day` : 'RM100/day';
  const swPrice = sw ? `${formatRM(sw.daily_price).replace('.00', '')}/day` : 'RM49/day';
  const ps4Price = ps4 ? `${formatRM(ps4.daily_price).replace('.00', '')}/day` : 'RM49/day';

  return (
    <section id="home" className="relative overflow-hidden gaming-grid-bg">
      {/* Glow accents */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-rose-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 top-20 h-96 w-96 rounded-full bg-blue-600/25 blur-[120px]" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300">
            <MapPin className="h-3.5 w-3.5" />
            {BUSINESS.location} • {BUSINESS.coverageText}
          </div>

          <h1 className="mt-6 text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            <span className="block">Level Up Your</span>
            <span className="bg-gradient-to-r from-rose-500 via-white to-blue-500 bg-clip-text text-transparent">
              Gaming Nights
            </span>
            <span className="mt-1 block text-2xl font-bold text-slate-300 sm:text-3xl">
              {BUSINESS.tagline}
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Rent ready-to-play Nintendo Switch OLED, PlayBox PS4, PlayStation 5, and HD Projectors
            for home hangouts, birthdays, corporate events, and tournaments across Selangor &amp; Kuala Lumpur.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#booking"
              className="btn-primary-gradient inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-base font-bold text-white transition"
            >
              Reserve Your Console
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href={BUSINESS.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-base font-semibold text-white transition hover:border-emerald-400/50 hover:bg-emerald-500/10"
            >
              <MessageCircle className="h-5 w-5 text-emerald-400" />
              WhatsApp {BUSINESS.whatsappDisplay}
            </a>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <Sparkles className="h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <div className="text-sm font-bold text-white">From RM49/day</div>
                <div className="text-xs text-slate-400">Plug &amp; play full sets</div>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <Truck className="h-5 w-5 shrink-0 text-blue-400" />
              <div>
                <div className="text-sm font-bold text-white">Delivery / Pickup</div>
                <div className="text-xs text-slate-400">Selangor &amp; KL only</div>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <div className="text-sm font-bold text-white">Trusted Local</div>
                <div className="text-xs text-slate-400">Bandar Mahkota Cheras</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-md lg:max-w-none">
            <div className="absolute -inset-1 rounded-3xl bg-gradient-to-tr from-rose-600/50 via-transparent to-blue-600/50 blur-xl" />
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0c101b] p-4 shadow-2xl">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 overflow-hidden rounded-2xl border border-white/10 bg-black/50">
                  <img
                    src={ps5Img}
                    alt={ps5?.product_name || 'PlayStation 5 Rental'}
                    className="h-52 w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="flex items-center justify-between px-4 py-3">
                    <div>
                      <div className="text-sm font-bold text-white">{ps5?.product_name || 'PlayStation 5'}</div>
                      <div className="text-xs text-slate-400">Next-gen 4K gaming</div>
                    </div>
                    <span className="rounded-lg bg-rose-600/20 px-2.5 py-1 text-xs font-bold text-rose-300">
                      {ps5Price}
                    </span>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/50">
                  <img
                    src={swImg}
                    alt={sw?.product_name || 'Nintendo Switch OLED Rental'}
                    className="h-32 w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="p-3">
                    <div className="truncate text-xs font-bold text-white">{sw?.product_name || 'Switch OLED'}</div>
                    <div className="text-xs font-semibold text-blue-400">{swPrice}</div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/50">
                  <img
                    src={ps4Img}
                    alt={ps4?.product_name || 'PlayBox PS4 Rental'}
                    className="h-32 w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="p-3">
                    <div className="truncate text-xs font-bold text-white">{ps4?.product_name || 'PlayBox PS4'}</div>
                    <div className="text-xs font-semibold text-blue-400">{ps4Price}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
