import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { apiFetch } from '../api/client';
import {
  SNAP_MAX_MILES,
  filterNeighborhoods,
  nearestNeighborhood,
  normalizePlace,
  type Neighborhood,
} from './snap';
import 'leaflet/dist/leaflet.css';
import './NeighborhoodPicker.css';

const DEFAULT_ID = 'santa-monica';
const METRO_DEFAULTS: Record<string, string> = {
  'los-angeles': 'santa-monica',
  'new-york': 'williamsburg',
};

type NeighborhoodPickerProps = {
  neighborhoodId?: string;
  onChange: (neighborhood: Neighborhood | null) => void;
};

type MoveSource = 'search' | 'map';

function MapBridge({
  selection,
  neighborhoods,
  moveSource,
  onSnap,
}: {
  selection: Neighborhood | null;
  neighborhoods: Neighborhood[];
  moveSource: React.MutableRefObject<MoveSource>;
  onSnap: (neighborhood: Neighborhood | null) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 180);
    return () => window.clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (!selection || moveSource.current === 'map') return undefined;
    const frame = window.requestAnimationFrame(() => {
      map.flyTo([selection.lat, selection.lng], Math.max(map.getZoom(), 13), {
        duration: 0.45,
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [map, moveSource, selection]);

  useMapEvents({
    moveend() {
      if (moveSource.current === 'search') {
        moveSource.current = 'map';
        return;
      }
      const center = map.getCenter();
      const nearest = nearestNeighborhood(neighborhoods, center.lat, center.lng);
      if (!nearest || nearest.miles > SNAP_MAX_MILES) {
        onSnap(null);
        return;
      }
      if (nearest.neighborhood.id !== selection?.id) {
        onSnap(nearest.neighborhood);
      }
    },
  });

  return selection ? (
    <CircleMarker
      center={[selection.lat, selection.lng]}
      radius={10}
      pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.9, weight: 2 }}
    />
  ) : null;
}

function NeighborhoodPicker({ neighborhoodId, onChange }: NeighborhoodPickerProps) {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [selection, setSelection] = useState<Neighborhood | null>(null);
  const [query, setQuery] = useState('');
  const [loadError, setLoadError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);
  const moveSource = useRef<MoveSource>('search');
  const appliedDefault = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const choose = useCallback((neighborhood: Neighborhood, source: MoveSource) => {
    moveSource.current = source;
    setSelection(neighborhood);
    setQuery(neighborhood.name);
    setSearchError('');
    onChangeRef.current(neighborhood);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await apiFetch('/locations/neighborhoods');
        const data = (await response.json().catch(() => ({}))) as {
          neighborhoods?: Neighborhood[];
          error?: { message?: string };
        };
        if (!response.ok) {
          throw new Error(data.error?.message || 'Could not load neighborhoods');
        }
        if (!cancelled) setNeighborhoods(data.neighborhoods || []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Could not load neighborhoods');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!neighborhoods.length) return;
    if (neighborhoodId) {
      const match = neighborhoods.find((neighborhood) => neighborhood.id === neighborhoodId);
      if (match && selection?.id !== match.id) choose(match, 'search');
      return;
    }
    if (appliedDefault.current || selection) return;
    const fallback =
      neighborhoods.find((neighborhood) => neighborhood.id === DEFAULT_ID) || neighborhoods[0];
    appliedDefault.current = true;
    choose(fallback, 'search');
  }, [choose, neighborhoodId, neighborhoods, selection]);

  const suggestions = useMemo(
    () => filterNeighborhoods(neighborhoods, query),
    [neighborhoods, query]
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (normalizePlace(trimmed).length < 3 || !neighborhoods.length) return undefined;
    if (selection && normalizePlace(selection.name) === normalizePlace(trimmed)) return undefined;
    const local = filterNeighborhoods(neighborhoods, trimmed);
    if (local.length === 1 && normalizePlace(local[0].name) === normalizePlace(trimmed)) {
      choose(local[0], 'search');
      return undefined;
    }
    if (local.length > 0) return undefined;

    const timer = window.setTimeout(() => {
      void (async () => {
        setSearching(true);
        try {
          const response = await apiFetch(
            `/locations/resolve?q=${encodeURIComponent(trimmed)}`
          );
          const data = (await response.json().catch(() => ({}))) as {
            neighborhood?: Neighborhood;
            error?: { message?: string };
          };
          if (!response.ok || !data.neighborhood) {
            setSearchError(
              data.error?.message ||
                'PadPal is only available in Los Angeles and New York right now.'
            );
            return;
          }
          const known =
            neighborhoods.find((neighborhood) => neighborhood.id === data.neighborhood?.id) ||
            data.neighborhood;
          choose(known, 'search');
        } catch {
          setSearchError('Could not look up that place.');
        } finally {
          setSearching(false);
        }
      })();
    }, 400);

    return () => window.clearTimeout(timer);
  }, [choose, neighborhoods, query, selection]);

  function focusMetro(metro: string) {
    const id = METRO_DEFAULTS[metro];
    const neighborhood = neighborhoods.find((place) => place.id === id);
    if (neighborhood) choose(neighborhood, 'search');
  }

  const center: [number, number] = selection
    ? [selection.lat, selection.lng]
    : [34.0195, -118.4912];

  return (
    <div className="pp-neighborhood">
      <div className="pp-neighborhood__metros" role="group" aria-label="City">
        <button type="button" onClick={() => focusMetro('los-angeles')}>
          Los Angeles
        </button>
        <button type="button" onClick={() => focusMetro('new-york')}>
          New York
        </button>
      </div>

      <label className="pp-neighborhood__search">
        <span className="pp-neighborhood__search-label">Search</span>
        <input
          value={query}
          placeholder="Santa Monica, Williamsburg…"
          aria-label="Search neighborhoods"
          autoCapitalize="words"
          onChange={(event) => {
            setQuery(event.target.value);
            setSearchError('');
          }}
        />
      </label>

      {suggestions.length > 0 &&
      normalizePlace(query) !== normalizePlace(selection?.name || '') ? (
        <ul className="pp-neighborhood__list">
          {suggestions.map((neighborhood) => (
            <li key={neighborhood.id}>
              <button type="button" onClick={() => choose(neighborhood, 'search')}>
                {neighborhood.name}
                <span>{neighborhood.city}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="pp-neighborhood__label" aria-live="polite">
        {selection?.name || 'Move the map to Los Angeles or New York'}
      </p>

      <div className="pp-neighborhood__map">
        {neighborhoods.length ? (
          <MapContainer
            center={center}
            zoom={13}
            minZoom={9}
            maxZoom={17}
            scrollWheelZoom
            style={{ width: '100%', height: '100%' }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap &copy; CARTO'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            />
            <MapBridge
              selection={selection}
              neighborhoods={neighborhoods}
              moveSource={moveSource}
              onSnap={(neighborhood) => {
                if (!neighborhood) {
                  moveSource.current = 'map';
                  setSelection(null);
                  setSearchError('Move the map back to Los Angeles or New York.');
                  onChangeRef.current(null);
                  return;
                }
                choose(neighborhood, 'map');
              }}
            />
          </MapContainer>
        ) : (
          <div className="pp-neighborhood__loading">{loadError || 'Loading map…'}</div>
        )}
      </div>

      {searching ? <p className="pp-neighborhood__hint">Finding the closest neighborhood…</p> : null}
      {searchError ? (
        <p className="pp-neighborhood__error" role="alert">
          {searchError}
        </p>
      ) : null}
    </div>
  );
}

export default NeighborhoodPicker;
