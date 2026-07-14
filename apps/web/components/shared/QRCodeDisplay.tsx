'use client';

import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download } from 'lucide-react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  caption?: string;
  downloadable?: boolean;
  fileName?: string;
}

export function QRCodeDisplay({
  value,
  size = 200,
  caption,
  downloadable = false,
  fileName = 'payment-qr-code',
}: QRCodeDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  function handleDownload() {
    const svg = containerRef.current?.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div ref={containerRef} className="p-4 bg-white rounded-2xl glow-accent">
        <QRCodeSVG
          value={value}
          size={size}
          bgColor="#ffffff"
          fgColor="#050816"
          level="M"
          includeMargin={false}
        />
      </div>
      {caption && (
        <p className="text-text-muted text-xs text-center">{caption}</p>
      )}
      {downloadable && (
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-2 text-text-muted hover:text-text-primary text-sm transition-colors"
        >
          <Download className="w-4 h-4" />
          Download QR Code
        </button>
      )}
    </div>
  );
}
