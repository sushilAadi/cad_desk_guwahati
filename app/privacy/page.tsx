import type { Metadata } from "next"
import { LookDefault } from "@/components/nav/look-default"

export const metadata: Metadata = {
  title: "Privacy Policy",
  alternates: { canonical: "/privacy" },
  description: "How CAD Desk Guwahati (Noonmati Centre) collects and uses your data.",
}

export default function PrivacyPolicyPage() {
  // only mentioned once the IDs are set in Vercel, so the policy never claims tracking we don't do (or hides it)
  const ga = !!process.env.NEXT_PUBLIC_GA_ID
  const pixel = !!process.env.NEXT_PUBLIC_META_PIXEL_ID
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <LookDefault />
      <h1 className="text-2xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="text-muted-foreground mt-2 text-sm">Last updated: December 2026</p>

      <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed">
        <p>
          CAD Desk Guwahati (Noonmati Centre) (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;) operates
          a WhatsApp-based course enquiry assistant and this website. This policy explains what
          information we collect when you contact us — over WhatsApp, our website, or in person —
          and how we use it.
        </p>

        <section>
          <h2 className="font-medium">Information we collect</h2>
          <p className="mt-2">
            When you message our WhatsApp number, we collect your name, phone number, the course
            or category you&apos;re interested in, and the content of your messages. If you use our
            website enquiry form, we collect your name, phone number, email (if you give it),
            qualification, the courses you choose, how you heard about us, your preferred mode
            (classroom or online), your message, the day and time you pick for a free demo class,
            and a friend&apos;s referral code if you enter one. If you joined with a referral code,
            we also keep your course fee, how much is paid, and whether the reward for the student
            who referred you has been given. That student can see how many friends they referred
            and whether they joined, but not your name or phone number. If you register for a course in person, we
            collect the details required for enrollment (name, date of birth, contact address,
            qualification, and related admission records). If you join a course, we also keep any
            fee amount due and its date, when we sent you reminders, and when a fee was marked
            paid.
          </p>
        </section>

        <section>
          <h2 className="font-medium">How we use your information</h2>
          <p className="mt-2">
            We use this information to respond to your course enquiries, answer questions about
            our programs, follow up with a callback when requested, and, if you enroll, to manage
            your registration. If you did not join, we may send you one WhatsApp message when a
            new batch of your course starts. We send it only once. We do
            not display or quote course fees over WhatsApp — fee and
            scholarship details are shared personally during counseling at our Noonmati centre.
          </p>
        </section>

        <section>
          <h2 className="font-medium">How your WhatsApp messages are processed</h2>
          <p className="mt-2">
            Messages sent to our WhatsApp number are delivered through Meta&apos;s WhatsApp Business
            Platform and processed by Google&apos;s Gemini AI to generate replies and identify course
            interest. Your enquiry details are then stored in our secure database (Supabase) so our
            counseling team can follow up. We do not use your WhatsApp messages for advertising or
            share them with unrelated third parties. Even when automatic replies are off, our
            website keeps a copy of messages sent to our WhatsApp number, so that student sign-up
            codes work and our staff can see the conversation.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Who handles your data for us</h2>
          <p className="mt-2">We use these service providers, and they only process data to run our services:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Meta (WhatsApp Business Platform): to send and receive WhatsApp messages.</li>
            <li>Google (Gemini AI): to write automatic replies when our WhatsApp assistant is switched on.</li>
            <li>Google sign-in: only for our staff login.</li>
            <li>Supabase: our database and file storage.</li>
            <li>Vercel: hosts this website.</li>
            {ga ? <li>Google Analytics: counts visits and enquiries on our public pages so we know which pages and ads work.</li> : null}
            {pixel ? <li>Meta Pixel: tells Meta when someone sends an enquiry after seeing our Facebook or Instagram ad, so we can measure our ads.</li> : null}
          </ul>
          <p className="mt-2">Some of these providers may store data outside India.</p>
        </section>

        <section>
          <h2 className="font-medium">Student accounts</h2>
          <p className="mt-2">
            If you create a student account, we confirm your phone number by asking you to send a
            short code from your own WhatsApp. Your 4-digit PIN is stored only in scrambled
            (hashed) form, so nobody at CAD Desk can read it. Your profile can hold your name,
            email, qualification, skills, the courses you requested or joined, your internship and
            job referral requests, and a photo if you add one. Your photo is shown on our Hire page
            if you join job referrals. Otherwise it can be seen only by someone who has its exact
            link, so only upload a photo you are happy to share. You can update your details from
            your profile. To remove a detail or your photo, message us and we will do it, or ask us
            to delete the whole account.
          </p>
        </section>

        <section>
          <h2 className="font-medium">What becomes public</h2>
          <p className="mt-2">Some details become public only if you choose them:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>an approved review shows your first name and first letter of your surname, your course, your rating and your words;</li>
            <li>joining job referrals shows a profile on our Hire page, as described in our Terms.</li>
          </ul>
          <p className="mt-2">Your phone number and email are never shown publicly.</p>
        </section>

        <section>
          <h2 className="font-medium">Children</h2>
          <p className="mt-2">
            If the student is under 18, a parent or guardian should fill in the enquiry form or
            agree to it. We use a minor&apos;s details only for admissions and do not use them for
            advertising.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Cookies</h2>
          <p className="mt-2">
            We use one cookie to keep students signed in (it lasts up to 30 days, or until you log
            out) and one for our staff login.{" "}
            {ga || pixel
              ? `On our public pages, ${[ga && "Google Analytics", pixel && "Meta Pixel"].filter(Boolean).join(" and ")} also set${ga && pixel ? "" : "s"} cookies to count visits and measure our ads. They are not used on the student or staff pages, and we never send them your name or phone number. You can block them in your browser settings.`
              : "We do not use advertising or tracking cookies."}
          </p>
        </section>

        <section>
          <h2 className="font-medium">Spam protection</h2>
          <p className="mt-2">
            To stop spam on the enquiry form, we keep a scrambled (hashed) version of the
            internet address a form was sent from. It cannot be turned back into your address and
            is used only to limit repeated submissions.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Data retention</h2>
          <p className="mt-2">
            How long we keep your data:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>While you are studying or doing an internship with us, or while a fee is pending: kept.</li>
            <li>After your course is completed: your account and records are deleted automatically 4 months later.</li>
            <li>If you are on job referrals: kept up to 1.5 years after your course is completed, or 4 months after you leave the list, whichever comes first.</li>
            <li>Enquiries that never become an admission: deleted 2 years after our last contact.</li>
            <li>WhatsApp chat records: deleted after 1 year.</li>
            <li>For tax and accounts, we keep a record of each fee paid (amount, date and course), with your name and phone number removed.</li>
            <li>So a referral code can&apos;t be used twice for the same person, we keep a one-way scrambled code made from your phone number after deleting your data. It does not store the number itself and is only used to check referral codes.</li>
            <li>An approved review stays on our website after your account is deleted, unless you ask us to remove it.</li>
            <li>Sign-in codes expire after 24 hours; PIN links expire after 30 minutes.</li>
          </ul>
          <p className="mt-2">
            If you cancel a requested course from your profile, we keep a short note of the
            cancellation on your enquiry.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Your rights under India&apos;s Digital Personal Data Protection Act, 2023</h2>
          <p className="mt-2">You can:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>ask what personal data we hold about you;</li>
            <li>correct it, update it, or have it deleted (see our <a href="/data-deletion" className="underline">data deletion page</a>);</li>
            <li>withdraw your consent at any time (we will then stop contacting you, but anything done before you withdrew stays valid);</li>
            <li>name a person who can use these rights for you if you die or cannot act yourself.</li>
          </ul>
          <p className="mt-2">
            <strong className="font-medium">Grievance contact:</strong> Centre Manager, CAD Desk Guwahati,
            Noonmati, Guwahati. Email:{" "}
            <a href="mailto:guwahati@caddeskindia.com" className="underline">guwahati@caddeskindia.com</a>.
            WhatsApp: +91 86382 70013. We reply within 30 days.
          </p>
          <p className="mt-2">
            If you are not satisfied with our reply, you can complain to the Data Protection Board
            of India. You can ask us for this policy in Assamese or Hindi.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Contact us</h2>
          <p className="mt-2">
            For any privacy questions, message us on WhatsApp or visit us at our Noonmati centre in
            Guwahati.
          </p>
        </section>
      </div>
    </main>
  )
}
