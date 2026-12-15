"use client"

import Script from "next/script"
import { usePathname } from "next/navigation"

// Set in Vercel (Project > Settings > Environment Variables). Unset = nothing loads.
const GA = process.env.NEXT_PUBLIC_GA_ID?.match(/^G-[A-Z0-9]+$/)?.[0]
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID?.match(/^\d{5,20}$/)?.[0]

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    fbq?: (...args: unknown[]) => void
  }
}

/** Google Analytics and Meta Pixel on public pages only (never the student or staff pages). */
export function Analytics() {
  const path = usePathname()
  if (/^\/(admin|student|login|auth)(\/|$)/.test(path)) return null
  return (
    <>
      {GA && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA}');`}</Script>
        </>
      )}
      {PIXEL && (
        <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL}');fbq('track','PageView');`}</Script>
      )}
    </>
  )
}

/** A sent enquiry. No name or phone goes to Google or Meta, only the type of request. */
export function trackLead(type: string) {
  window.gtag?.("event", "generate_lead", { lead_type: type })
  window.fbq?.("track", "Lead", { content_category: type })
}
