import LandingContent from "@/components/landing-content";
import { LandingFooter } from "@/components/landing-footer";
import { LandingHero } from "@/components/landing-hero";
import { LandingNabvbar } from "@/components/landing-navbar";
import { LandingCta, LandingPricing } from "@/components/landing-pricing";

const LandingPage = () => {
  return (
    <div className="h-full">
      <LandingNabvbar />
      <LandingHero />
      <LandingContent />
      <LandingPricing />
      <LandingCta />
      <LandingFooter />
    </div>
  );
};

export default LandingPage;
