"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { STORE } from "@/lib/seedData";
import { captureSource } from "@/lib/attribution";

// Site-wide extras mounted once from the root layout: records the visitor's
// promotion channel, and gives phones a thumb-reach contact bar.
export default function SiteChrome() {
  const pathname = usePathname();
  useEffect(() => {
    captureSource();
  }, []);

  const onContact = pathname === "/contact";
  return (
    <nav className="f31-actionbar" aria-label="快速聯絡門市">
      <a href={STORE.phoneHref}>
        <PhoneGlyph />
        來電
      </a>
      {STORE.lineUrl ? (
        <a href={STORE.lineUrl} className="f31-actionbar-line">
          LINE
        </a>
      ) : null}
      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE.address)}`} target="_blank" rel="noopener noreferrer">
        <PinGlyph />
        導航
      </a>
      {onContact ? null : (
        <Link href="/contact#inquiry" className="f31-actionbar-primary">
          預約賞錶
        </Link>
      )}
    </nav>
  );
}

function PhoneGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </svg>
  );
}

function PinGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}
