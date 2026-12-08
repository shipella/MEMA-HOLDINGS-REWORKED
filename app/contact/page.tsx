import { ContactPage } from "@/components/site/pages"
export const metadata = { title: "Contact MEMA | MEMA Holdings" }
export default async function Page({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const { product } = await searchParams
  return <ContactPage product={["M2M", "FIBRE", "LIPA", "M-KULIMA"].includes(product || "") ? product : "M2M"} />
}
