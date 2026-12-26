import { useState } from 'react';
import { Code2 } from 'lucide-react';

interface Props {
  src: string;
  alt: string;
  className?: string;
}

export function ImageWithFallback({ src, alt, className = '' }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-[#121020] via-[#1B1236] to-[#0D0918] text-[#00F0FF]/70 ${className}`}
      >
        <div className="flex flex-col items-center gap-2 px-4 text-center">
          <Code2 className="w-8 h-8" aria-hidden="true" />
          <span className="text-xs font-medium text-[#B9B5CC] line-clamp-2">{alt}</span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
