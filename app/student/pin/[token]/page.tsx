import { readPinLink } from "@/lib/student"
import { PinForm } from "../../forms"

export default async function SetPinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const ok = await readPinLink(token)
  return (
    <div className="px-5 py-10 md:px-[60px] lg:px-[100px]"><div className="mx-auto max-w-[1440px]">
      <h1 className="text-3xl font-semibold text-ink">Set your PIN</h1>
      {ok ? (
        <>
          <p className="mt-2 mb-6 text-ink-2">Pick 4 digits you will remember. You will use them with your phone number to log in.</p>
          <div className="max-w-[560px]"><PinForm token={token} /></div>
        </>
      ) : (
        <p className="mt-4 text-ink-2">
          This link has expired or was already used. Send &quot;Reset my PIN&quot; to +91 86382 70013 on WhatsApp for a new one.
        </p>
      )}
    </div></div>
  )
}
