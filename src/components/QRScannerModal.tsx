import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { isValidMobile, sanitizeMobile } from '../data/defaults';

interface QRScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScanResult: (queryOrMobile: string) => void;
}

export function QRScannerModal({ open, onClose, onScanResult }: QRScannerModalProps) {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handledScanRef = useRef(false);

  useEffect(() => {
    if (!open) return;

    handledScanRef.current = false;
    setCameraError(null);
    setCameraActive(false);
    setManualInput('');
    setManualError('');

    const elementId = 'grsr-qr-reader-region';
    let cancelled = false;

    const startScanner = async () => {
      try {
        const scanner = new Html5Qrcode(elementId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
          },
          (decodedText) => {
            if (handledScanRef.current) return;
            const trimmed = decodedText.trim();
            const mobile = sanitizeMobile(trimmed);
            const isMemberId = /^GR(SR)?-\d{4,10}$/i.test(trimmed);

            if (isValidMobile(mobile) || isMemberId) {
              handledScanRef.current = true;
              const resolved = isValidMobile(mobile) ? mobile : trimmed.toUpperCase();
              scanner
                .stop()
                .catch(() => {})
                .finally(() => {
                  onScanResult(resolved);
                });
            }
          },
          () => {
            // ignore frame misses
          }
        );

        if (!cancelled) {
          setCameraActive(true);
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? err.message
              : 'Camera access unavailable or permission denied.'
          );
          setCameraActive(false);
        }
      }
    };

    const timer = setTimeout(startScanner, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      const current = scannerRef.current;
      scannerRef.current = null;
      if (current) {
        current
          .stop()
          .catch(() => {})
          .finally(() => {
            try {
              current.clear();
            } catch {
              // ignore
            }
          });
      }
    };
  }, [open, onScanResult]);

  if (!open) return null;

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = manualInput.trim();
    const mobile = sanitizeMobile(trimmed);
    if (isValidMobile(mobile)) {
      setManualError('');
      onScanResult(mobile);
      return;
    }
    if (/^GR(SR)?-\d{4,10}$/i.test(trimmed)) {
      setManualError('');
      onScanResult(trimmed.toUpperCase());
      return;
    }
    setManualError('Enter a 10-digit Mobile Number or Member ID (e.g., GR-8492).');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="royal-card w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#D4AF37]/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1C180E] border border-[#D4AF37]/40 flex items-center justify-center text-[#F5D061] shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 id="qr-modal-title" className="text-lg font-semibold text-[#F8F5EE]">
                Scan Customer QR
              </h3>
              <p className="text-xs text-[#C5B358] mt-0.5">
                Scan the back of the guest&apos;s Digital Loyalty Card
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#C5B358]/70 hover:text-[#F8F5EE] hover:bg-white/5 cursor-pointer"
            aria-label="Close QR scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4">
          <div className="relative rounded-xl overflow-hidden bg-[#0B0B0B] border border-[#D4AF37]/30 min-h-[240px] flex flex-col items-center justify-center">
            <div id="grsr-qr-reader-region" className="w-full" />
            {!cameraActive && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-4 bg-[#0B0B0B]/90">
                <Camera className="w-7 h-7 text-[#D4AF37]" />
                <p className="text-sm text-[#F8F5EE]">Starting camera scanner...</p>
                <p className="text-xs text-[#C5B358]/80">Allow camera permission to scan card QR.</p>
              </div>
            )}
            {cameraError && (
              <div className="p-5 text-center space-y-2">
                <Camera className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="text-sm font-medium text-[#F8F5EE]">Camera Scanner Unavailable</p>
                <p className="text-xs text-[#C5B358]/80 leading-relaxed">
                  {cameraError}. Enter the 10-digit Mobile or Member ID below.
                </p>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleManualSubmit} className="mt-5 pt-4 border-t border-[#D4AF37]/20">
          <label htmlFor="manual-qr-mobile" className="block text-xs font-medium text-[#C5B358] mb-2">
            Manual Member ID / Mobile Lookup
          </label>
          <div className="flex gap-2">
            <input
              id="manual-qr-mobile"
              type="text"
              value={manualInput}
              onChange={(e) => {
                setManualInput(e.target.value);
                setManualError('');
              }}
              placeholder="Mobile or GR-8492"
              className="royal-input flex-1 rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold bg-gold-gradient text-[#0B0B0B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Find
            </button>
          </div>
          {manualError && <p className="mt-2 text-xs text-red-400">{manualError}</p>}
        </form>
      </div>
    </div>
  );
}
