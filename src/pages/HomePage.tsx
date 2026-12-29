import { useEffect, useState, useCallback } from 'react';
import { Navbar } from '../components/public/Navbar';
import { Hero } from '../components/public/Hero';
import { ProductCatalogue } from '../components/public/ProductCatalogue';
import { HowItWorks } from '../components/public/HowItWorks';
import { BookingForm } from '../components/public/BookingForm';
import { FAQSection } from '../components/public/FAQSection';
import { ContactSection } from '../components/public/ContactSection';
import { BlogPreviewSection } from '../components/public/BlogPreviewSection';
import { Footer } from '../components/public/Footer';
import { supabase } from '../lib/supabase';
import type { Product } from '../types/database';

export function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [preselectedProductId, setPreselectedProductId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (!active) return;
      if (!error && data) {
        setProducts(data as Product[]);
      }
      setLoading(false);
    }
    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const handleClearPreselect = useCallback(() => setPreselectedProductId(null), []);

  return (
    <div className="min-h-screen bg-[#07090f] text-white">
      <Navbar />
      <main>
        <Hero products={products} />
        <ProductCatalogue
          products={products}
          loading={loading}
          onSelectProduct={(id) => setPreselectedProductId(id)}
        />
        <HowItWorks />
        <BookingForm
          products={products}
          preselectedProductId={preselectedProductId}
          onClearPreselect={handleClearPreselect}
        />
        <BlogPreviewSection />
        <FAQSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
