import { Check, PartyPopper, PlusCircle, Gamepad2, ArrowRight } from 'lucide-react';
import type { Product } from '../../types/database';
import { formatRM } from '../../lib/format';
import { getFallbackProductImage } from '../../config/business';

interface ProductCatalogueProps {
  products: Product[];
  loading: boolean;
  onSelectProduct: (productId: string) => void;
}

export function ProductCatalogue({ products, loading, onSelectProduct }: ProductCatalogueProps) {
  const personal = products.filter((p) => p.category === 'personal');
  const events = products.filter((p) => p.category === 'event');
  const addons = products.filter((p) => p.category === 'addon');

  const scrollToBook = (id: string) => {
    onSelectProduct(id);
    const el = document.getElementById('booking');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="products" className="py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-300">
            <Gamepad2 className="h-3.5 w-3.5" />
            Live Rental Catalogue
          </span>
          <h2 className="mt-4 text-3xl font-black text-white sm:text-4xl">
            Choose Your Gaming Setup
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400 sm:text-base">
            Transparent pricing synced directly with our management system. Mix consoles, event packages, and add-ons in one booking.
          </p>
        </div>

        {/* Personal Rental */}
        <div id="personal-rental" className="mt-14 scroll-mt-24">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h3 className="text-2xl font-extrabold text-white">Personal Rental</h3>
              <p className="text-sm text-slate-400">Daily rates for home gaming sessions, staycations, and weekend gatherings.</p>
            </div>
            <span className="rounded-lg bg-blue-600/20 px-3 py-1 text-xs font-semibold text-blue-300">
              Charged per day
            </span>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-96 animate-pulse rounded-2xl border border-white/10 bg-white/5" />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {personal.map((product) => (
                <div
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220] transition hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-950/40"
                >
                  <div className="relative h-56 overflow-hidden bg-black">
                    <img
                      src={product.image_url || getFallbackProductImage(product.slug, product.category)}
                      alt={product.product_name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute right-3 top-3 rounded-xl bg-black/80 px-3 py-1.5 backdrop-blur-md">
                      <span className="text-lg font-black text-white">{formatRM(product.daily_price).replace('.00', '')}</span>
                      <span className="text-xs font-medium text-slate-300">/day</span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h4 className="text-xl font-bold text-white">{product.product_name}</h4>
                    <p className="mt-2 text-sm text-slate-400">{product.description}</p>
                    <ul className="mt-4 space-y-2">
                      {product.features.map((feat) => (
                        <li key={feat} className="flex items-center gap-2 text-sm text-slate-200">
                          <Check className="h-4 w-4 shrink-0 text-blue-400" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => scrollToBook(product.id)}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-500/40 bg-blue-600/15 px-4 py-2.5 text-sm font-bold text-blue-200 transition hover:bg-blue-600 hover:text-white"
                    >
                      Select for Booking
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Event Rental */}
        <div id="event-rental" className="mt-20 scroll-mt-24">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <PartyPopper className="h-6 w-6 text-rose-500" />
                <h3 className="text-2xl font-extrabold text-white">Event Rental Packages</h3>
              </div>
              <p className="mt-1 text-sm text-slate-400">
                Built for birthdays, corporate days, weddings, roadshows, and gaming tournaments.
              </p>
            </div>
            <span className="rounded-lg bg-rose-600/20 px-3 py-1 text-xs font-semibold text-rose-300">
              Flat event package price
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {events.map((product) => (
              <div
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#131325] to-[#0b0e18] transition hover:border-rose-500/50"
              >
                <div className="relative h-40 overflow-hidden bg-black">
                  <img
                    src={product.image_url || getFallbackProductImage(product.slug, product.category)}
                    alt={product.product_name}
                    className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                    loading="lazy"
                  />
                  <div className="absolute left-3 top-3 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                    Event
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h4 className="text-lg font-bold text-white">{product.product_name}</h4>
                  <div className="mt-1 text-2xl font-black text-rose-400">
                    {formatRM(product.event_price).replace('.00', '')}
                    <span className="ml-1 text-xs font-medium text-slate-400">/ event</span>
                  </div>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-400">{product.description}</p>
                  <ul className="mt-3 space-y-1.5">
                    {product.features.slice(0, 3).map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-xs text-slate-200">
                        <Check className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => scrollToBook(product.id)}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-600/15 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-600 hover:text-white"
                  >
                    Book Event Package
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add-ons */}
        {addons.length > 0 && (
          <div className="mt-14">
            {addons.map((addon) => (
              <div
                key={addon.id}
                className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-[#0c1a2a] via-[#0d1220] to-[#1a0f1f] p-6 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={addon.image_url || getFallbackProductImage(addon.slug, addon.category)}
                    alt={addon.product_name}
                    className="h-20 w-20 shrink-0 rounded-xl border border-white/10 object-cover"
                    loading="lazy"
                  />
                  <div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
                      <PlusCircle className="h-3.5 w-3.5" /> Optional Add-On
                    </span>
                    <h4 className="mt-1 text-xl font-extrabold text-white">{addon.product_name}</h4>
                    <p className="mt-0.5 text-sm text-slate-300">{addon.description}</p>
                  </div>
                </div>
                <div className="flex w-full items-center justify-between gap-5 sm:w-auto sm:justify-end">
                  <div className="text-right">
                    <div className="text-2xl font-black text-white">
                      {formatRM(addon.daily_price).replace('.00', '')}
                    </div>
                    <div className="text-xs text-slate-400">per unit add-on</div>
                  </div>
                  <button
                    onClick={() => scrollToBook(addon.id)}
                    className="rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
                  >
                    Add to Booking
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
