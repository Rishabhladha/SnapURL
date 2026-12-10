import React, { useState, useEffect } from 'react';
import { Copy, Check, Download, X, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import ModalDialog from './ModalDialog';

const QrCodeModal = ({ url, isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (isOpen && url) {
      setImgLoaded(false);
      setImgError(false);
    }
  }, [isOpen, url]);

  if (!url) return null;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=12&data=${encodeURIComponent(
    url
  )}&color=141413&bgcolor=FFFFFF`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadQr = async () => {
    try {
      setDownloading(true);
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const slug = url.split('/').pop() || 'shorturl';
      link.download = `snapurl-${slug}-qr.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      toast.success('QR code downloaded');
    } catch {
      toast.error('Could not download QR code');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="qr-modal-title" maxWidth="370px">
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div className="min-w-0">
          <h1 id="qr-modal-title" className="text-[15px] font-semibold text-[var(--text)]">
            QR Code
          </h1>
          <p className="mono truncate text-[12px] text-[var(--accent)]" title={url}>
            {url.replace(/^https?:\/\//, '')}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close QR code dialog"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex flex-col items-center p-6">
        <div className="relative flex h-[222px] w-[222px] items-center justify-center rounded-xl border border-white/15 bg-white p-3 shadow-xl">
          {!imgLoaded && !imgError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#6b7280]">
              <span className="spinner h-5 w-5 border-black/15 border-t-[#141413]" aria-hidden="true" />
              <span className="text-[11px]">Generating QR…</span>
            </div>
          )}
          {imgError ? (
            <p className="px-4 text-center text-[12px] text-[var(--error)]">
              Could not load QR preview.
            </p>
          ) : (
            <img
              src={qrImageUrl}
              alt={`QR code for ${url}`}
              width={196}
              height={196}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-[196px] w-[196px] transition-opacity duration-150 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>

        <div className="mt-5 flex w-full gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="btn-secondary flex-1 justify-center text-[13px]"
          >
            {copied ? (
              <>
                <Check size={14} className="text-[var(--ok)]" aria-hidden="true" />
                <span className="text-[var(--ok)]">Copied</span>
              </>
            ) : (
              <>
                <Copy size={14} aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={downloading}
            className="btn-primary flex-1 justify-center text-[13px]"
          >
            <Download size={14} aria-hidden="true" />
            <span>{downloading ? 'Saving…' : 'Download'}</span>
          </button>
        </div>

        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-[12px] text-[var(--text-muted)] transition hover:text-[var(--text)]"
        >
          <span>Open link</span>
          <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>
    </ModalDialog>
  );
};

export default QrCodeModal;
