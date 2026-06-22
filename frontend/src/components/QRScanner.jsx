/**
 * RailGuard - QRScanner Component
 * Uses html5-qrcode to scan QR codes from camera.
 * Falls back to manual token input.
 */

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, KeyRound } from 'lucide-react';

export default function QRScanner({ onScan, onError }) {
  const scannerRef = useRef(null);
  const html5QrRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [cameraError, setCameraError] = useState('');

  const startScanner = async () => {
    if (html5QrRef.current) return;

    try {
      const html5Qr = new Html5Qrcode('qr-reader');
      html5QrRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          stopScanner();
          try {
            const payload = JSON.parse(decodedText);
            onScan(payload.token || decodedText);
          } catch {
            onScan(decodedText);
          }
        },
        () => {} // suppress per-frame errors
      );
      setScanning(true);
      setCameraError('');
    } catch (err) {
      setCameraError('Camera access denied. Use manual entry below.');
      setManualMode(true);
      html5QrRef.current = null;
    }
  };

  const stopScanner = async () => {
    if (html5QrRef.current) {
      try {
        await html5QrRef.current.stop();
        html5QrRef.current.clear();
      } catch {}
      html5QrRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    startScanner();
    return () => { stopScanner(); };
  }, []);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualToken.trim()) onScan(manualToken.trim());
  };

  return (
    <div className="space-y-4">
      {/* Camera View */}
      {!manualMode && (
        <div className="relative">
          <div
            id="qr-reader"
            ref={scannerRef}
            className="w-full rounded-xl overflow-hidden"
            style={{ minHeight: '280px', background: '#0c4a6e' }}
          />
          {scanning && (
            <div className="absolute top-2 left-2 badge-allowed">
              <Camera className="w-3 h-3" />
              Scanning...
            </div>
          )}
          {cameraError && (
            <div className="mt-2 text-sm text-danger-400 flex items-center gap-1">
              <CameraOff className="w-4 h-4" />
              {cameraError}
            </div>
          )}
        </div>
      )}

      {/* Toggle Manual Mode */}
      <button
        type="button"
        id="toggle-manual-qr-btn"
        onClick={() => { stopScanner(); setManualMode(!manualMode); }}
        className="btn-secondary w-full text-sm py-2"
      >
        <KeyRound className="w-4 h-4" />
        {manualMode ? 'Switch to Camera Scanner' : 'Enter Token Manually'}
      </button>

      {/* Manual Input */}
      {manualMode && (
        <form onSubmit={handleManualSubmit} className="space-y-3 animate-fade-in">
          <div>
            <label className="form-label">QR Token / Verification Code</label>
            <input
              id="manual-token-input"
              type="text"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Paste token from QR code..."
              className="input-field font-mono text-sm"
              autoFocus
            />
          </div>
          <button type="submit" id="submit-token-btn" className="btn-primary w-full">
            Verify Token
          </button>
        </form>
      )}
    </div>
  );
}
