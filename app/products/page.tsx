import { SiteShell, ProductsIntro } from "@/components/site/pages"
import Catalogue from "@/components/site/catalogue"
export const metadata = { title: "Shop Routers | MEMA Holdings" }
export default function Page() {
  return <SiteShell><ProductsIntro /><Catalogue full /></SiteShell>
}
