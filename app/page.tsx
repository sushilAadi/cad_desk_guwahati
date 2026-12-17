import { getFlags } from "@/lib/flags"
import { SiteHeader } from "@/components/nav/site-header"
import { Storefront } from "@/components/home/storefront"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"
import { getUniversities } from "@/lib/universities-server"
import { approvedReviews } from "@/lib/reviews"
import { googleRating } from "@/lib/google-places"
import { FAQ, ORG_LD, SITE_NAME } from "@/lib/site"

export const revalidate = 300

export default async function Home() {
  const flags = await getFlags()
  const [courses, universities, reviews, rating] = await Promise.all([getPublicCourses(), getUniversities(), approvedReviews(12), googleRating()])
  const groups = groupByCategory(courses)

  const provider = { "@id": ORG_LD["@id"] }
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ORG_LD,
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      {
        "@type": "ItemList",
        name: "CAD/CAM & IT courses",
        itemListElement: courses.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Course",
            name: c.title,
            description: c.caption ?? `${c.title} training at ${SITE_NAME}`,
            provider,
          },
        })),
      },
    ],
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groups} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} dark={flags.dark_default} frame={flags.frame_default} />
      <Storefront groups={groups} universities={universities} reviews={reviews} rating={rating} internship={flags.internship} job={flags.job_help} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </div>
  )
}
