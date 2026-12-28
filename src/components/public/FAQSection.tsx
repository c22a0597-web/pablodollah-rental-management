import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Which areas do you cover?',
    a: 'Pablodollah Rental Game currently serves Selangor and Kuala Lumpur ONLY. Self-pickup is available at Bandar Mahkota Cheras, Selangor.',
  },
  {
    q: 'Is my booking automatically confirmed after submitting the form?',
    a: 'No. Submitting the form logs your inquiry in our system and generates a unique Booking Reference. After WhatsApp redirection, our team will confirm stock availability and payment details.',
  },
  {
    q: 'Can I rent more than one console or mix personal & event packages?',
    a: 'Yes! Use the selectable checkbox cards in our booking form to choose multiple consoles, event packages, and projector add-ons with custom quantities.',
  },
  {
    q: 'What is included with the Nintendo Switch OLED and PlayBox PS4?',
    a: 'Nintendo Switch OLED comes as a full set with 15+ games, 4 controllers, and dock included. PlayBox PS4 includes a built-in monitor, 12+ games, 4 controllers, and HDMI cable.',
  },
  {
    q: 'How is the rental duration calculated?',
    a: 'Personal rental duration counts inclusively from your rental start date to return date (minimum 1 day). Event packages are priced flat per event per unit.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept DuitNow QR, Bank Transfer, Online Banking (FPX), and Cash upon confirmed arrangement via WhatsApp. Official PDF receipts are issued once payment is recorded.',
  },
];

export function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 border-t border-white/10 bg-[#0a0e19] py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400">Questions?</span>
          <h2 className="mt-2 text-3xl font-black text-white sm:text-4xl">Frequently Asked Questions</h2>
        </div>

        <div className="mt-10 space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={faq.q}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220] transition hover:border-white/20"
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="text-sm font-semibold text-white sm:text-base">{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-rose-400' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-white/5 px-6 pb-5 pt-3 text-sm leading-relaxed text-slate-300">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
