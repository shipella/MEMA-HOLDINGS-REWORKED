import { SiteShell, PackagesIntro } from "@/components/site/pages"
import { InternetPlans } from "@/components/site/catalogue"
export const metadata = { title: "Internet Plans | MEMA Holdings" }
export default function Page() { return <SiteShell><PackagesIntro /><InternetPlans /><InternetPlans fibre /></SiteShell> }
