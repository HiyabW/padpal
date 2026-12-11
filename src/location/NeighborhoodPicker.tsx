import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { apiFetch } from '../api/client';
import { PrimaryButton, TextInput } from '../components/ui';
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
const OUT_OF_RANGE = 'PadPal is only available in Los Angeles and New York right now.';
const CARTO_KEY = process.env.REACT_APP_CARTO_API_KEY;
const TILE_URL = CARTO_KEY
  ? `https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CARTO_KEY)}`
  : 'https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png';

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
      radius={9}
      pathOptions={{
        className: 'pp-neighborhood__pin',
        color: 'var(--pp-color-accent)',
        fillColor: 'var(--pp-color-accent)',
        fillOpacity: 1,
        weight: 2,
      }}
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
  const [locating, setLocating] = useState(false);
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
    () => filterNeighborhoods(neighborhoods, query).slice(0, 4),
    [neighborhoods, query]
  );
  const showSuggestions =
    suggestions.length > 0 && normalizePlace(query) !== normalizePlace(selection?.name || '');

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
            setSearchError(data.error?.message || OUT_OF_RANGE);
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

  const locateMe = () => {
    setSearchError('');
    if (!navigator.geolocation) {
      setSearchError('Location is not available on this device.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = nearestNeighborhood(
          neighborhoods,
          position.coords.latitude,
          position.coords.longitude
        );
        setLocating(false);
        if (!nearest || nearest.miles > SNAP_MAX_MILES) {
          setSearchError(OUT_OF_RANGE);
          return;
        }
        choose(nearest.neighborhood, 'search');
      },
      () => {
        setLocating(false);
        setSearchError('Could not read your location. Search for a neighborhood instead.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const center: [number, number] = selection
    ? [selection.lat, selection.lng]
    : [34.0195, -118.4912];

  return (
    <div className="pp-neighborhood">
      <div className="pp-neighborhood__search">
        <TextInput
          id="neighborhood-search"
          value={query}
          placeholder="Neighborhood or city"
          aria-label="Search neighborhoods"
          autoCapitalize="words"
          autoCorrect="off"
          enterKeyHint="search"
          error={Boolean(searchError)}
          onChange={(event) => {
            setQuery(event.target.value);
            setSearchError('');
          }}
          onBlur={() => {
            if (selection && !query.trim()) setQuery(selection.name);
          }}
        />
      </div>

      {showSuggestions ? (
        <ul className="pp-neighborhood__list">
          {suggestions.map((neighborhood) => (
            <li key={neighborhood.id}>
              <button type="button" onClick={() => choose(neighborhood, 'search')}>
                <span>{neighborhood.name}</span>
                <span className="pp-neighborhood__list-city">{neighborhood.city}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="pp-neighborhood__map">
        {neighborhoods.length ? (
          <MapContainer
            center={center}
            zoom={13}
            minZoom={9}
            maxZoom={17}
            zoomControl
            scrollWheelZoom
            style={{ width: '100%', height: '100%' }}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap &copy; CARTO"
              url={TILE_URL}
            />
            <MapBridge
              selection={selection}
              neighborhoods={neighborhoods}
              moveSource={moveSource}
              onSnap={(neighborhood) => {
                if (!neighborhood) {
                  moveSource.current = 'map';
                  setSelection(null);
                  setQuery('');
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

      <PrimaryButton
        variant="secondary"
        fullWidth
        loading={locating}
        disabled={!neighborhoods.length}
        onClick={locateMe}
      >
        Locate me
      </PrimaryButton>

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
