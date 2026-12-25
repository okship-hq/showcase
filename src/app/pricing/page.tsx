import Link from 'next/link';
import { PricingSection, FaqSection } from '@/components/LandingSections';

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10] text-[#f4f4f5]">
      <header className="border-b border-[#232832] bg-[#0b0d10]/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="font-mono text-sm font-semibold">ShipPulse AI</Link>
          <div className="flex items-center gap-4 text-xs text-[#98a1b0]">
            <Link href="/dashboard" className="hover:underline">Dashboard</Link>
            <Link href="/login" className="hover:underline">Sign In</Link>
          </div>
        </div>
      </header>
      <PricingSection />
      <FaqSection />
    </div>
  );
}
