import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
} from 'maplibre-gl';
import { apiFetch } from '../api/client';
import { PrimaryButton, TextInput } from '../components/ui';
import {
  SNAP_MAX_MILES,
  filterNeighborhoods,
  nearestNeighborhood,
  normalizePlace,
  type Neighborhood,
} from './snap';
import 'maplibre-gl/dist/maplibre-gl.css';
import './NeighborhoodPicker.css';

const DEFAULT_ID = 'santa-monica';
const OUT_OF_RANGE = 'PadPal is only available in Los Angeles and New York right now.';
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const DEFAULT_CENTER: [number, number] = [-118.4912, 34.0195];
const MAP_WORKER_URL = `${(process.env.PUBLIC_URL || '/').replace(/\/?$/, '/')}maplibre-gl-worker.mjs`;

// Webpack rewrites MapLibre's import.meta.url to a file:// build path; point at the
// static worker copied into dist/public so vector tiles can parse in the browser.
// Named import keeps setWorkerUrl from being tree-shaken out of the production bundle.
setWorkerUrl(MAP_WORKER_URL);

type NeighborhoodPickerProps = {
  neighborhoodId?: string;
  onChange: (neighborhood: Neighborhood | null) => void;
};

type MoveSource = 'search' | 'map';

function NeighborhoodMap({
  selection,
  neighborhoods,
  moveSource,
  onSnap,
  onError,
}: {
  selection: Neighborhood | null;
  neighborhoods: Neighborhood[];
  moveSource: React.MutableRefObject<MoveSource>;
  onSnap: (neighborhood: Neighborhood | null) => void;
  onError: (message: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const neighborhoodsRef = useRef(neighborhoods);
  const onSnapRef = useRef(onSnap);
  const onErrorRef = useRef(onError);
  neighborhoodsRef.current = neighborhoods;
  onSnapRef.current = onSnap;
  onErrorRef.current = onError;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const map = new MapLibreMap({
      container,
      style: MAP_STYLE,
      center: selection ? [selection.lng, selection.lat] : DEFAULT_CENTER,
      zoom: 13,
      minZoom: 9,
      maxZoom: 17,
    });
    map.addControl(new NavigationControl({ showCompass: false }), 'top-left');
    const pin = document.createElement('div');
    pin.className = 'pp-neighborhood__pin';
    const marker = new Marker({ element: pin });
    mapRef.current = map;
    markerRef.current = marker;

    const onMoveEnd = () => {
      if (moveSource.current === 'search') {
        moveSource.current = 'map';
        return;
      }
      const center = map.getCenter();
      const nearest = nearestNeighborhood(neighborhoodsRef.current, center.lat, center.lng);
      if (!nearest || nearest.miles > SNAP_MAX_MILES) {
        onSnapRef.current(null);
        return;
      }
      onSnapRef.current(nearest.neighborhood);
    };
    const onMapError = (event: { error?: Error | { message?: string } }) => {
      const message =
        event.error instanceof Error
          ? event.error.message
          : event.error?.message || 'Map failed to load.';
      onErrorRef.current(message);
    };
    map.on('moveend', onMoveEnd);
    map.on('error', onMapError);
    const timer = window.setTimeout(() => map.resize(), 180);

    return () => {
      window.clearTimeout(timer);
      map.off('moveend', onMoveEnd);
      map.off('error', onMapError);
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The map instance is created once. Later selection changes fly the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveSource]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    if (!selection) {
      marker.remove();
      return;
    }
    marker.setLngLat([selection.lng, selection.lat]).addTo(map);
    if (moveSource.current === 'map') return;
    map.flyTo({
      center: [selection.lng, selection.lat],
      zoom: Math.max(map.getZoom(), 13),
      duration: 450,
      essential: true,
    });
  }, [moveSource, selection]);

  return <div ref={containerRef} className="pp-neighborhood__canvas" />;
}

function NeighborhoodPicker({ neighborhoodId, onChange }: NeighborhoodPickerProps) {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [selection, setSelection] = useState<Neighborhood | null>(null);
  const [query, setQuery] = useState('');
  const [loadError, setLoadError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [mapError, setMapError] = useState('');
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
          <NeighborhoodMap
            selection={selection}
            neighborhoods={neighborhoods}
            moveSource={moveSource}
            onError={setMapError}
            onSnap={(neighborhood) => {
              if (!neighborhood) {
                moveSource.current = 'map';
                setSelection(null);
                setQuery('');
                setSearchError('Move the map back to Los Angeles or New York.');
                onChangeRef.current(null);
                return;
              }
              if (neighborhood.id === selection?.id) return;
              choose(neighborhood, 'map');
            }}
          />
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
        📍 Locate me
      </PrimaryButton>

      {searching ? <p className="pp-neighborhood__hint">Finding the closest neighborhood…</p> : null}
      {mapError ? (
        <p className="pp-neighborhood__error" role="alert">
          {mapError}
        </p>
      ) : null}
      {searchError ? (
        <p className="pp-neighborhood__error" role="alert">
          {searchError}
        </p>
      ) : null}
    </div>
  );
}

export default NeighborhoodPicker;
