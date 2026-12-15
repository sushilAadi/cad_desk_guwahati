const CELL = "border-line p-6 sm:p-8"
const S = "skeleton rounded-md"

/** Same shimmer as the home page, shaped like the profile grid. */
export default function Loading() {
  return (
    <div aria-busy className="bg-paper">
      <div className="grid md:grid-cols-[2fr_1fr]">
        <div className={`${CELL} border-b md:border-r`}><div className={`${S} mt-8 h-24 w-2/3 sm:h-28`} /></div>
        <div className={`${CELL} space-y-4 border-b`}>
          <div className={`${S} h-4 w-24`} />
          <div className={`${S} h-8 w-40`} />
          <div className={`${S} h-4 w-32`} />
        </div>
      </div>
      <div className="grid md:grid-cols-3">
        <div className={`${CELL} space-y-4 border-b md:border-r`}>
          <div className={`${S} h-10 w-48`} />
          <div className={`${S} h-4 w-full`} />
          <div className={`${S} h-4 w-4/5`} />
        </div>
        <div className={`${CELL} border-b md:border-r`}><div className="skeleton aspect-[4/5] w-full" /></div>
        <div className={`${CELL} space-y-3 border-b`}>
          <div className={`${S} h-32 w-full rounded-2xl`} />
          <div className={`${S} h-32 w-full rounded-2xl`} />
        </div>
      </div>
    </div>
  )
}
