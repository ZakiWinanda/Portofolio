import { createContext, useContext } from 'react';

export const PortfolioContext = createContext(null);

export function usePortfolioData() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolioData must be used inside PortfolioProvider');
  }
  return ctx;
}
