import { Gamepad2 } from 'lucide-react';
import { BUSINESS } from '../../config/business';

interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-blue-600 p-[2px] shadow-lg shadow-rose-900/30">
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#07090f]">
          <Gamepad2 className="h-5 w-5 text-white" />
        </div>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-extrabold tracking-wide text-white sm:text-base">
            PABLO<span className="text-rose-500">DOLLAH</span>
          </div>
          <div className="text-[10px] font-semibold tracking-[0.18em] text-blue-400">
            {BUSINESS.tagline.replace('.', '')}
          </div>
        </div>
      )}
    </div>
  );
}
