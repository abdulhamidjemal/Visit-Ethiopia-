import React, { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/sections/Hero';
import { HistoricalJourney } from './components/sections/HistoricalJourney';
import { DestinationExplorer } from './components/sections/DestinationExplorer';
import { CulturalHeritage } from './components/sections/CulturalHeritage';
import { InteractiveMap } from './components/sections/InteractiveMap';
import { DestinationModal } from './components/common/DestinationModal';

export default function App() {
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [mapDestinationId, setMapDestinationId] = useState('lalibela');

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0D0C0B] text-[#F4EFE6] selection:bg-[#C89D54]/30 selection:text-[#F4EFE6]">
        <Navbar />

        <main>
          <Hero />
          <HistoricalJourney onSelectDestination={setSelectedDossier} />
          <DestinationExplorer onSelectDestination={setSelectedDossier} />
          <CulturalHeritage />
          <InteractiveMap
            selectedDestinationId={mapDestinationId}
            onChangeDestinationId={setMapDestinationId}
            onSelectDestination={setSelectedDossier}
          />
        </main>

        <Footer />

        <DestinationModal
          destination={selectedDossier}
          onClose={() => setSelectedDossier(null)}
          onFocusMap={(destId) => setMapDestinationId(destId)}
        />
      </div>
    </MotionConfig>
  );
}
