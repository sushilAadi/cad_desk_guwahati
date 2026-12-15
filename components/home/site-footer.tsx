const DISPLAY = "font-[family-name:var(--font-display)] uppercase tracking-[-0.01em]"

/** Landing page footer: centre address and the big CAD DESK wordmark. Shared by the home page and student pages. */
export function SiteFooter() {
  return (
    <>
      <div data-rule className="mt-16 grid gap-6 border-t border-line pt-8 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:mt-24">
        <p className={`${DISPLAY} text-4xl leading-none text-ink`}>Our centre<br />in Guwahati</p>
        <div>
          <p className="text-xl font-medium text-ink">Noonmati</p>
          <p className="mt-1 text-base text-ink-2">CAD Desk Guwahati, Noonmati, Guwahati, Assam</p>
          <a href="tel:+918638270013" className="mt-4 inline-block text-sm text-ink underline underline-offset-4">+91 86382 70013</a>
          <nav aria-label="Legal" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-3">
            <a href="/privacy" className="transition-colors hover:text-ink">Privacy Policy</a>
            <a href="/terms" className="transition-colors hover:text-ink">Terms of Service</a>
            <a href="/data-deletion" className="transition-colors hover:text-ink">Delete my data</a>
          </nav>
        </div>
      </div>
      <p data-rule aria-hidden className={`${DISPLAY} mt-16 select-none overflow-hidden whitespace-nowrap text-center text-[min(21.5vw,340px)] leading-[0.8] text-brand lg:mt-24`}>
        CAD DESK
      </p>
    </>
  )
}
