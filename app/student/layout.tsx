import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Student login",
  robots: { index: false },
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line px-5 py-4 md:px-[60px]">
        <Link href="/" className="text-sm font-semibold text-ink">CAD Desk Guwahati</Link>
      </header>
      <main className="mx-auto max-w-[1180px] px-5 py-10 md:px-8">{children}</main>
    </div>
  )
}
