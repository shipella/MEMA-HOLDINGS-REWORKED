import Navbar from "@/components/navbar"
import HeroSlider from "@/components/hero-slider"
import ProductsSection from "@/components/products-section"
import PackagesSection from "@/components/packages-section"
import ServicesSection from "@/components/services-section"
import AgriSection from "@/components/agri-section"
import AboutSection from "@/components/about-section"
import ContactSection from "@/components/contact-section"
import Footer from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <HeroSlider />
      <ProductsSection />
      <PackagesSection />
      <ServicesSection />
      <AgriSection />
      <AboutSection />
      <ContactSection />
      <Footer />
    </main>
  )
}
