import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PORTFOLIO_DATA } from '../data/portfolioData';
import { PortfolioContext } from './usePortfolioData';

const DATA_STORAGE_KEY = 'zaikchi_cms_data_v9';
const AUTH_HASH_STORAGE_KEY = 'zaikchi_cms_passhash_v2';
const SESSION_UNLOCK_KEY = 'zaikchi_cms_unlocked_v2';

// SHA-256 of default studio passkey ("zaikchi2026")
const DEFAULT_PASSKEY_HASH = 'ddb891c5c4a203d9bf525de9603e5486fcd09b93b8534efcc276ab72ebdce1d6';

async function sha256Hex(text) {
  if (window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(text);
    const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return text;
}

function loadSavedData() {
  try {
    const raw = window.localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return DEFAULT_PORTFOLIO_DATA;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PORTFOLIO_DATA,
      ...parsed,
      hero: { ...DEFAULT_PORTFOLIO_DATA.hero, ...(parsed.hero || {}) },
      about: { ...DEFAULT_PORTFOLIO_DATA.about, ...(parsed.about || {}) },
      contact: { ...DEFAULT_PORTFOLIO_DATA.contact, ...(parsed.contact || {}) },
    };
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

export function PortfolioProvider({ children }) {
  const [data, setData] = useState(loadSavedData);

  // Sync accent CSS variable live whenever CMS updates accentColor
  useEffect(() => {
    const accent = data.accentColor || DEFAULT_PORTFOLIO_DATA.accentColor;
    document.documentElement.style.setProperty('--accent', accent);
    // Pick contrasting ink based on relative luminance of accent
    const hex = accent.replace('#', '');
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      document.documentElement.style.setProperty('--accent-ink', lum > 0.62 ? '#000000' : '#f3f1ec');
    }
  }, [data.accentColor]);

  const persistData = useCallback((nextData) => {
    setData(nextData);
    try {
      window.localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(nextData));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const updateSection = useCallback(
    (key, value) => {
      setData((prev) => {
        const next = { ...prev, [key]: value };
        try {
          window.localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  const resetAll = useCallback(() => {
    setData(DEFAULT_PORTFOLIO_DATA);
    try {
      window.localStorage.removeItem(DATA_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const verifyPasskey = useCallback(async (input) => {
    const storedHash = window.localStorage.getItem(AUTH_HASH_STORAGE_KEY) || DEFAULT_PASSKEY_HASH;
    const candidateHash = await sha256Hex(input.trim());
    const ok = candidateHash === storedHash;
    if (ok) {
      try {
        window.sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
      } catch {
        // Ignore
      }
    }
    return ok;
  }, []);

  const updatePasskey = useCallback(async (newPasskey) => {
    if (!newPasskey || newPasskey.trim().length < 4) return false;
    const nextHash = await sha256Hex(newPasskey.trim());
    window.localStorage.setItem(AUTH_HASH_STORAGE_KEY, nextHash);
    return true;
  }, []);

  const isSessionUnlocked = useCallback(() => {
    try {
      return window.sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  }, []);

  const lockSession = useCallback(() => {
    try {
      window.sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        data,
        persistData,
        updateSection,
        resetAll,
        verifyPasskey,
        updatePasskey,
        isSessionUnlocked,
        lockSession,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}
