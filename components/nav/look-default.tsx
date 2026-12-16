import { InlineScript } from "@/components/inline-script"
import { getFlags } from "@/lib/flags"

/** Pages without the site header: apply the admin's default dark mode / page borders before first paint (a visitor's own choice still wins). */
export async function LookDefault() {
  const f = await getFlags()
  return <InlineScript html={`try{var d=document.documentElement,t=localStorage.getItem("theme"),r=localStorage.getItem("frame");d.classList.toggle("dark",t?t==="dark":${f.dark_default});d.dataset.frame=r||"${f.frame_default ? "on" : "off"}"}catch(e){}`} />
}
