"use client";
import { useState } from "react";

export function ShareButton({ url, title, text }: { url: string; title: string; text?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ url, title, text });
        return;
      } catch {
        /* cancelled — fall through to copy */
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={share} className="btn btn-primary">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
          <path d="M13 3a3 3 0 1 1-2.8 4.1L7.9 8.4a3 3 0 0 1 0 3.2l2.3 1.3a3 3 0 1 1-.6 1.2l-2.3-1.3a3 3 0 1 1 0-5.6l2.3-1.3A3 3 0 0 1 13 3Z" />
        </svg>
        {copied ? "Link copied!" : "Share profile"}
      </button>
      <a
        className="btn btn-outline"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
      >
        LinkedIn
      </a>
      <a
        className="btn btn-outline"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
      >
        WhatsApp
      </a>
    </div>
  );
}
