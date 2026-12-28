import { CalendarCheck, Gamepad2, MessageCircle, Truck } from 'lucide-react';

const STEPS = [
  {
    icon: Gamepad2,
    step: '01',
    title: 'Choose Console or Package',
    desc: 'Pick one or multiple personal consoles, event packages, and optional projector add-ons.',
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  },
  {
    icon: CalendarCheck,
    step: '02',
    title: 'Submit Booking Inquiry',
    desc: 'Select your Selangor/KL location, dates, and quantity. Get an instant price breakdown and booking ID.',
    accent: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
  },
  {
    icon: MessageCircle,
    step: '03',
    title: 'Confirm via WhatsApp',
    desc: 'You’ll be redirected to WhatsApp with your booking details pre-filled so we can confirm availability quickly.',
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    icon: Truck,
    step: '04',
    title: 'Pickup or Delivery & Play!',
    desc: 'Collect at Bandar Mahkota Cheras or arrange doorstep delivery within Selangor & Kuala Lumpur.',
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y border-white/10 bg-[#0a0e19] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-rose-400">Simple Process</span>
          <h2 className="mt-2 text-3xl font-black text-white sm:text-4xl">How It Works</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
            From booking inquiry to first press start in four easy steps.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-white/10 bg-[#0d1220] p-6 transition hover:border-white/25"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${item.accent}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-3xl font-black text-white/10">{item.step}</span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
