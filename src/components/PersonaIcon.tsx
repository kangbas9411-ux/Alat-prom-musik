import { useState } from 'react';
import { Code2, Compass, GraduationCap, PenTool } from 'lucide-react';
import type { PersonaId } from '../shared/personas.ts';
import { GEMINI_AVATAR_URL } from '../utils/storage.ts';

interface PersonaIconProps {
  personaId: PersonaId;
  className?: string;
}

export function PersonaIcon({ personaId, className = 'w-4 h-4' }: PersonaIconProps) {
  switch (personaId) {
    case 'creative':
      return <PenTool className={className} aria-hidden="true" />;
    case 'coding':
      return <Code2 className={className} aria-hidden="true" />;
    case 'mentor':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'general':
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
}

interface GeminiAvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<NonNullable<GeminiAvatarProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
};

export function GeminiAvatar({
  size = 'md',
  className = '',
  alt = 'Avatar Gemini AI Kangbas Chat',
}: GeminiAvatarProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden border border-[#2B4366] bg-[#0D1B2E] flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src={GEMINI_AVATAR_URL}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2DD4BF]/25 via-[#0D1B2E] to-[#FBBF24]/25"
          aria-label={alt}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-1/2 h-1/2 text-[#2DD4BF]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
          </svg>
        </div>
      )}
    </div>
  );
}
