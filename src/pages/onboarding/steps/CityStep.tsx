import React, { useEffect, useMemo, useState } from 'react';
import cities from '../../survey/components/surveyOptionsSelect/cities';
import './steps.css';

export type CityStepProps = {
  value: string[];
  onChange: (value: string[]) => void;
};

const CITY_LABELS = cities.map((city) => city.label);
const DEFAULT_CITY = 'Los Angeles, California';
/** Chrome-free West LA mosaic (OSM tiles, no zoom / attribution UI). */
const LA_MAP_SRC = '/onboarding/map-los-angeles.jpg';
const LA_COORDS = { lat: 34.03, lng: -118.42 };

function isLosAngeles(label: string): boolean {
  return /^los angeles,/i.test(label.trim());
}

type Coords = { lat: number; lng: number };

function osmEmbedSrc({ lat, lng }: Coords): string {
  const dLng = 0.08;
  const dLat = 0.055;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${
    lng - dLng
  }%2C${lat - dLat}%2C${lng + dLng}%2C${lat + dLat}&layer=mapnik`;
}

/** Forward-geocode a city label via Nominatim (no API key). */
async function geocodeCity(label: string): Promise<Coords | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        label
      )}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) return null;
    const rows = (await response.json()) as Array<{ lat?: string; lon?: string }>;
    const row = rows[0];
    if (!row?.lat || !row?.lon) return null;
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}

function CityStep({ value, onChange }: CityStepProps) {
  const selected = value[0] || DEFAULT_CITY;
  const [query, setQuery] = useState(selected);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState('');
  const [coords, setCoords] = useState<Coords>(LA_COORDS);

  useEffect(() => {
    if (!value[0]) {
      onChange([DEFAULT_CITY]);
      setQuery(DEFAULT_CITY);
    }
    // Intentionally once on mount for default city.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the map centered on the selected city (LA uses a static asset).
  useEffect(() => {
    let cancelled = false;
    if (isLosAngeles(selected)) {
      setCoords(LA_COORDS);
      return undefined;
    }

    void (async () => {
      const next = await geocodeCity(selected);
      if (!cancelled && next) setCoords(next);
    })();

    return () => {
      cancelled = true;
    };
  }, [selected]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return CITY_LABELS.filter((label) => label.toLowerCase().includes(q)).slice(0, 6);
  }, [query]);

  const shortLabel = selected.split(',')[0] || selected;
  const useStaticMap = isLosAngeles(selected);
  const mapSrc = useMemo(() => osmEmbedSrc(coords), [coords]);

  const locateMe = () => {
    setLocateError('');
    if (!navigator.geolocation) {
      setLocateError('Geolocation is not available on this device.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          setCoords({ lat: latitude, lng: longitude });
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            { headers: { Accept: 'application/json' } }
          );
          const data = (await response.json()) as {
            address?: { city?: string; town?: string; state?: string };
          };
          const cityName = data.address?.city || data.address?.town;
          const state = data.address?.state;
          const composed = cityName && state ? `${cityName}, ${state}` : '';
          const match =
            CITY_LABELS.find((label) => label.toLowerCase() === composed.toLowerCase()) ||
            CITY_LABELS.find(
              (label) =>
                cityName && label.toLowerCase().startsWith(`${cityName.toLowerCase()},`)
            ) ||
            DEFAULT_CITY;
          setQuery(match);
          onChange([match]);
          setOpen(false);
        } catch {
          setQuery(DEFAULT_CITY);
          onChange([DEFAULT_CITY]);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocateError('Could not read your location. Pick a city instead.');
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div className="pp-onboarding-step pp-onboarding-step--city">
      <div className="pp-onboarding-city-plain">
        <button
          type="button"
          className="pp-onboarding-city-plain__trigger"
          aria-expanded={open}
          aria-label="Choose city"
          onClick={() => setOpen((prev) => !prev)}
        >
          <ChevronDown />
          <span>{shortLabel}</span>
        </button>

        {open ? (
          <div className="pp-onboarding-city-plain__panel">
            <input
              className="pp-onboarding-city-plain__input"
              value={query}
              placeholder="Search cities"
              aria-label="Search cities"
              autoFocus
              onChange={(event) => setQuery(event.target.value)}
            />
            <ul className="pp-onboarding-city-list">
              {suggestions.map((label) => (
                <li key={label}>
                  <button
                    type="button"
                    className="pp-onboarding-city-list__item"
                    onClick={() => {
                      setQuery(label);
                      onChange([label]);
                      setOpen(false);
                    }}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="pp-onboarding-map">
        {useStaticMap ? (
          <img
            className="pp-onboarding-map__static"
            src={LA_MAP_SRC}
            alt=""
            draggable={false}
          />
        ) : (
          <iframe title="Selected city map" src={mapSrc} loading="lazy" />
        )}
      </div>

      <button
        type="button"
        className="pp-onboarding-locate"
        onClick={locateMe}
        disabled={locating}
      >
        <span className="pp-onboarding-locate__pin" aria-hidden="true">
          📍
        </span>
        {locating ? 'Locating…' : 'Locate me'}
      </button>

      {locateError ? (
        <p className="pp-onboarding-step__error pp-onboarding-step__error--city" role="alert">
          {locateError}
        </p>
      ) : null}
    </div>
  );
}

function ChevronDown() {
  return (
    <svg
      className="pp-onboarding-city-plain__chevron"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default CityStep;
