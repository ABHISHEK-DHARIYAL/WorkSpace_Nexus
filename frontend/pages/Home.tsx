import React from 'react';

import HeroSection from '../components/home/HeroSection';
import ValueStrip from '../components/home/ValueStrip';
import FeaturesSection from '../components/home/FeaturesSection';
import EditorShowcase from '../components/home/EditorShowcase';
import LifecycleSection from '../components/home/LifecycleSection';
import CapabilitiesSection from '../components/home/CapabilitiesSection';
import FinalCTASection from '../components/home/FinalCTASection';
import Footer from '../components/home/Footer';

/**
 * The homepage is a composition of focused section components
 * (components/home/*); each section owns its own layout/animation concerns.
 */
const Home: React.FC = () => {
  return (
    <div>
      <HeroSection />
      <ValueStrip />
      <FeaturesSection />
      <EditorShowcase />
      <LifecycleSection />
      <CapabilitiesSection />
      <FinalCTASection />
      <Footer />
    </div>
  );
};

export default Home;
