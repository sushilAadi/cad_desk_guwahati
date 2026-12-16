import type { Metadata } from "next"
import { LookDefault } from "@/components/nav/look-default"

export const metadata: Metadata = {
  title: "Terms of Service",
  alternates: { canonical: "/terms" },
  description: "Terms for using the CAD Desk Guwahati WhatsApp assistant and website.",
}

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <LookDefault />
      <h1 className="text-2xl font-semibold tracking-tight">Terms of Service</h1>
      <p className="text-muted-foreground mt-2 text-sm">Last updated: December 2026</p>

      <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed">
        <p>
          These terms apply to your use of CAD Desk Guwahati&apos;s (Noonmati Centre) WhatsApp
          assistant and website. By messaging our WhatsApp number or using our website, you agree
          to these terms.
        </p>

        <section>
          <h2 className="font-medium">What our WhatsApp assistant does</h2>
          <p className="mt-2">
            Our WhatsApp assistant is an automated, AI-powered tool that answers questions about
            our courses, categories, and admissions process, and helps route your enquiry to our
            counseling team. It is provided for informational purposes and does not replace advice
            from our staff.
          </p>
        </section>

        <section>
          <h2 className="font-medium">No course fees quoted automatically</h2>
          <p className="mt-2">
            Our assistant does not display or quote course fees, discounts, or scholarship amounts.
            All fee and scholarship information is provided personally during 1-on-1 counseling at
            our Noonmati centre.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Payments</h2>
          <p className="mt-2">
            At present, our WhatsApp assistant does not process payments or generate payment links.
            If this changes in the future, any payment link will only be generated with your
            explicit request and will be clearly identified before you pay. Course fees are paid
            at our Noonmati centre. Any refund is decided by the centre case by case and handled in
            person. Nothing is refunded automatically or online.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Referring a friend</h2>
          <p className="mt-2">
            When the referral offer is on, a student who has joined a course with us can share
            their student ID as a referral code. These rules apply:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>The code is only for new students: a phone number that has never enquired with us or had a student login before. It cannot be used for your own number.</li>
            <li>The new student gets the discount shown on the enquiry form, a percentage of their course fee, taken off when they join.</li>
            <li>The student who shared the code gets the reward shown on their student page, a percentage of the friend&apos;s course fee after the discount. The reward becomes due only after the friend has joined and paid at least half of that fee.</li>
            <li>One reward per new student, even if they enquire more than once or enter more than one code. The first valid code counts.</li>
            <li>A student can earn rewards for up to the number of friends shown on their student page. Friends after that still get their discount.</li>
            <li>Discounts and rewards are given in person at our Noonmati centre. They are not paid online, cannot be transferred, and have no cash value beyond what the centre agrees with you.</li>
            <li>We may refuse a discount or reward if a code is misused, for example with numbers that belong to the same person.</li>
            <li>We can pause, change or end the offer at any time. Rewards already earned under the rules above are still given.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-medium">Accuracy</h2>
          <p className="mt-2">
            We aim to keep course information accurate, but course availability, curriculum, and
            schedules may change. Please confirm details with our counseling team before making
            decisions based solely on the WhatsApp assistant&apos;s responses.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Student accounts</h2>
          <p className="mt-2">
            A student account is for one person and is linked to your own phone number. Keep your
            PIN private. A course shown as Requested is not a confirmed seat: batch, fees and
            admission are confirmed only by our centre, after which the course shows as Learning.
            You can cancel a requested course yourself; a joined course can only be changed by
            contacting the centre. Internship and job referral requests are not a promise of
            placement. We may block an account that is misused or that gives false details.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Job referrals and internships</h2>
          <p className="mt-2">
            If you join job referrals, a public profile appears on our &quot;Hire&quot; page with
            your student ID, first name and first letter of your surname, your course, your skills
            and your photo (if you added one). It never shows your phone number or email. You can
            leave job referrals from your profile at any time, and the public profile is removed.
            Internships and job referrals are help we offer, not a promise of an internship, a job,
            or a salary.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Reminders on WhatsApp</h2>
          <p className="mt-2">
            If you join a course, we may send you WhatsApp reminders about missed classes or about
            a fee that is due. These are reminders only. We never ask for card or bank details,
            your UPI PIN, or a one-time code from your bank or any other app. To stop reminders,
            message us on WhatsApp or tell the centre.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Reviews</h2>
          <p className="mt-2">
            Only students with a joined or completed course can send a review. A review appears on
            our website only after we approve it. It shows your first name and first letter of your
            surname, your course, your star rating and your words. We may hide a review that is
            abusive, false or off-topic. You can ask us to remove your review at any time.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Governing law</h2>
          <p className="mt-2">
            These terms are governed by the laws of India. Courts in Guwahati, Assam have
            jurisdiction.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Changes</h2>
          <p className="mt-2">
            We may update these terms from time to time; continued use of our WhatsApp assistant or
            website after changes means you accept the updated terms.
          </p>
        </section>

        <section>
          <h2 className="font-medium">Contact us</h2>
          <p className="mt-2">
            Questions about these terms can be sent to us via WhatsApp or in person at our Noonmati
            centre in Guwahati.
          </p>
          <p className="mt-2">
            <strong className="font-medium">Grievance contact:</strong> Centre Manager, CAD Desk Guwahati,
            Noonmati, Guwahati. Email:{" "}
            <a href="mailto:guwahati@caddeskindia.com" className="underline">guwahati@caddeskindia.com</a>.
            WhatsApp: +91 86382 70013. We reply within 30 days.
          </p>
        </section>
      </div>
    </main>
  )
}
