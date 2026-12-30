/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ToastBanner } from './components/DashboardLayout';
import { useVoltRescue, VoltRescueProvider } from './context/VoltRescueContext';
import { AIAgentControlRoom } from './pages/AIAgentControlRoom';
import { Analytics } from './pages/Analytics';
import { CommandCenter } from './pages/CommandCenter';
import { DriverImpact } from './pages/DriverImpact';
import { FaultIntelligence } from './pages/FaultIntelligence';
import { IncidentHistory } from './pages/IncidentHistory';
import { LandingPage } from './pages/LandingPage';
import { RecoveryWorkflow } from './pages/RecoveryWorkflow';
import { Settings } from './pages/Settings';
import { StationNetwork } from './pages/StationNetwork';
import { TechnicianManagement } from './pages/TechnicianManagement';

const AppRouter: React.FC = () => {
  const { route } = useVoltRescue();

  const renderPage = () => {
    switch (route) {
      case 'overview':
        return <LandingPage />;
      case 'command-center':
        return <CommandCenter />;
      case 'fault-intelligence':
        return <FaultIntelligence />;
      case 'station-network':
        return <StationNetwork />;
      case 'ai-agents':
        return <AIAgentControlRoom />;
      case 'technicians':
        return <TechnicianManagement />;
      case 'driver-impact':
        return <DriverImpact />;
      case 'analytics':
        return <Analytics />;
      case 'incident-history':
        return <IncidentHistory />;
      case 'recovery-workflow':
        return <RecoveryWorkflow />;
      case 'settings':
        return <Settings />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={route}
          initial={{ opacity: 0.92 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.92 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
      <ToastBanner />
    </>
  );
};

export default function App() {
  return (
    <VoltRescueProvider>
      <AppRouter />
    </VoltRescueProvider>
  );
}
