import React, { useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { safeMediaUrl } from '../core/resilience/ErrorBoundary';

interface AvatarProps {
  name: string;
  src?: string;
  gradient?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
  online?: boolean;
  className?: string;
}

const SIZE_CLS = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  gradient = 'from-[#0B63F6] to-[#38BDF8]',
  size = 'md',
  ring = false,
  online = false,
  className = '',
}) => {
  const [broken, setBroken] = useState(false);
  const validSrc = safeMediaUrl(src);
  const initials = (name || 'U')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const inner = (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold text-white bg-gradient-to-br ${gradient} ${SIZE_CLS[size]} ${className}`}
    >
      {validSrc && !broken ? (
        <img
          src={validSrc}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );

  return (
    <div className="relative inline-flex shrink-0">
      {ring ? (
        <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-[#FF3D7F] via-[#FF6B4A] to-[#0B63F6]">
          <div className="p-[2px] rounded-full bg-white dark:bg-[#0B0F19]">{inner}</div>
        </div>
      ) : (
        inner
      )}
      {online && (
        <span
          className="absolute bottom-0 end-0 w-3 h-3 rounded-full bg-[#16A34A] border-2 border-white dark:border-[#0B0F19]"
          aria-label="Online"
        />
      )}
    </div>
  );
};

export const VerifiedBadge: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <BadgeCheck
    className={`shrink-0 text-[#0B63F6] fill-[#0B63F6] stroke-white dark:stroke-[#0B0F19] ${className}`}
    aria-label="Verified"
  />
);
