/**
 * RailGuard - Simulation Context
 * Global simulation state shared across the entire app.
 * When simMode is ON, BookTicket and any geo-check uses simPosition
 * instead of real GPS, so demo changes on the map instantly affect booking.
 */

import { createContext, useContext, useState, useCallback } from 'react';

const SimContext = createContext(null);

export function SimProvider({ children }) {
  const [simMode, setSimMode]         = useState(false);
  const [simPosition, setSimPosition] = useState(null); // { lat, lng }
  const [simTracks, setSimTracks]     = useState([]);   // extra track points added in sim

  const enableSim = useCallback((startPos) => {
    setSimMode(true);
    if (startPos) setSimPosition(startPos);
  }, []);

  const disableSim = useCallback(() => {
    setSimMode(false);
    setSimPosition(null);
    setSimTracks([]);
  }, []);

  const updateSimPosition = useCallback((lat, lng) => {
    setSimPosition({ lat, lng });
  }, []);

  const addSimTracks = useCallback((points) => {
    setSimTracks((prev) => [...prev, ...points]);
  }, []);

  const clearSimTracks = useCallback(() => {
    setSimTracks([]);
  }, []);

  return (
    <SimContext.Provider value={{
      simMode,
      simPosition,
      simTracks,
      enableSim,
      disableSim,
      updateSimPosition,
      addSimTracks,
      clearSimTracks,
    }}>
      {children}
    </SimContext.Provider>
  );
}

export function useSim() {
  const ctx = useContext(SimContext);
  if (!ctx) throw new Error('useSim must be used inside <SimProvider>');
  return ctx;
}
