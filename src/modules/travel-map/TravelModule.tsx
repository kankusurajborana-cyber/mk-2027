import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Compass,
  Film,
  Globe2,
  Heart,
  Image as ImageIcon,
  Layers,
  MapPin,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { useWebGLSupport } from '../../hooks/useWebGLSupport';
import { saveMediaFile } from '../../services/mediaService';
import { haversineKm, todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer, Modal } from '../../components/ui/Primitives';
import { CesiumEarth } from './CesiumEarth';
import { ThreeFallbackGlobe } from './ThreeFallbackGlobe';
import type { TravelCategory, TravelPlace } from '../../types/lifeos';
import bmwM4DreamImg from '../../assets/images/bmw-m4-dream.jpg';
import dreamHorizonImg from '../../assets/images/dream-horizon.jpg';

const PRESET_COORDINATES: Array<{ name: string; city: string; country: string; lat: number; lng: number }> = [
  { name: 'Interlaken & Lauterbrunnen', city: 'Interlaken', country: 'Switzerland', lat: 46.6863, lng: 7.8632 },
  { name: 'Lake Como', city: 'Como', country: 'Italy', lat: 45.9866, lng: 9.2572 },
  { name: 'Munich BMW Welt', city: 'Munich', country: 'Germany', lat: 48.177, lng: 11.5563 },
  { name: 'Tokyo Shibuya', city: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503 },
  { name: 'Dubai Downtown', city: 'Dubai', country: 'UAE', lat: 25.1972, lng: 55.2744 },
  { name: 'London Westminster', city: 'London', country: 'United Kingdom', lat: 51.5007, lng: -0.1246 },
  { name: 'New York Manhattan', city: 'New York', country: 'USA', lat: 40.758, lng: -73.9855 },
  { name: 'Manali & Rohtang Pass', city: 'Manali', country: 'India', lat: 32.2432, lng: 77.1892 },
  { name: 'Goa Chapora Coast', city: 'Goa', country: 'India', lat: 15.6056, lng: 73.7367 },
];

export const TravelModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const webglSupported = useWebGLSupport();

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TravelCategory>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [collectionFilter, setCollectionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [lightweightGlobe, setLightweightGlobe] = useState(!webglSupported);
  const [activeSubView, setActiveSubView] = useState<'globe' | 'timeline' | 'gallery'>('globe');
  const [recapOpen, setRecapOpen] = useState(false);
  const [recapIdx, setRecapIdx] = useState(0);

  // Add place modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [geocodingStatus, setGeocodingStatus] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    city: '',
    country: '',
    lat: '45.9866',
    lng: '9.2572',
    category: 'VISITED' as TravelCategory,
    visitDate: todayISO(),
    collectionName: 'Personal Journeys',
    description: '',
    memories: '',
    favourite: false,
  });

  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const currentYear = new Date().getFullYear().toString();

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.travelPlaces.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (yearFilter !== 'ALL' && !(p.visitDate || '').startsWith(yearFilter)) return false;
      if (collectionFilter !== 'ALL' && p.collectionName !== collectionFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.city.toLowerCase().includes(q) &&
        !p.country.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data.travelPlaces, categoryFilter, yearFilter, collectionFilter, searchQuery]);

  const selectedPlace = useMemo(
    () => data.travelPlaces.find((p) => p.id === selectedPlaceId) || null,
    [data.travelPlaces, selectedPlaceId]
  );

  const stats = useMemo(() => {
    const visited = data.travelPlaces.filter((p) => p.category === 'VISITED');
    const countries = new Set(visited.map((p) => p.country.trim().toLowerCase())).size;
    const cities = new Set(visited.map((p) => p.city.trim().toLowerCase())).size;
    const totalDistance = visited.reduce((sum, p) => sum + (p.distanceKm || 0), 0);
    const favourites = data.travelPlaces.filter((p) => p.favourite).length;
    const thisYear = visited.filter((p) => (p.visitDate || '').startsWith(currentYear)).length;
    const collections = Array.from(new Set(data.travelPlaces.map((p) => p.collectionName).filter(Boolean)));
    const years = Array.from(
      new Set(data.travelPlaces.map((p) => (p.visitDate ? p.visitDate.slice(0, 4) : '')).filter(Boolean))
    ).sort((a, b) => b.localeCompare(a));

    return {
      countries,
      cities,
      totalSaved: data.travelPlaces.length,
      totalTrips: visited.length,
      totalDistance,
      favourites,
      thisYear,
      collections,
      years,
      visited,
    };
  }, [data.travelPlaces, currentYear]);

  const handleLookupDestination = async () => {
    const q = form.name.trim() || `${form.city} ${form.country}`.trim();
    if (!q) return;
    const preset = PRESET_COORDINATES.find(
      (p) => p.name.toLowerCase().includes(q.toLowerCase()) || p.city.toLowerCase().includes(q.toLowerCase())
    );
    if (preset) {
      setForm((f) => ({
        ...f,
        name: preset.name,
        city: preset.city,
        country: preset.country,
        lat: String(preset.lat),
        lng: String(preset.lng),
      }));
      setGeocodingStatus('Matched destination coordinates.');
      return;
    }

    if (!navigator.onLine) {
      setGeocodingStatus('Offline: please enter Latitude and Longitude manually.');
      return;
    }

    try {
      setGeocodingStatus('Searching coordinates...');
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
      );
      const json = await res.json();
      if (Array.isArray(json) && json[0]) {
        setForm((f) => ({
          ...f,
          lat: Number(json[0].lat).toFixed(4),
          lng: Number(json[0].lon).toFixed(4),
        }));
        setGeocodingStatus('Coordinates found and populated.');
      } else {
        setGeocodingStatus('Not found — enter Latitude/Longitude manually.');
      }
    } catch {
      setGeocodingStatus('Lookup unavailable — enter Latitude/Longitude manually.');
    }
  };

  const handleAddPlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const lat = parseFloat(form.lat) || 0;
    const lng = parseFloat(form.lng) || 0;
    const distanceKm = haversineKm(data.profile.homeLat, data.profile.homeLng, lat, lng);
    const now = new Date().toISOString();

    const fresh: TravelPlace = {
      id: uid('tr'),
      name: form.name.trim(),
      city: form.city.trim() || form.name.trim(),
      country: form.country.trim() || 'India',
      lat,
      lng,
      category: form.category,
      visitDate: form.category === 'VISITED' ? form.visitDate : undefined,
      description: form.description.trim(),
      memories: form.memories.trim(),
      collectionName: form.collectionName.trim() || 'Personal Journeys',
      favourite: form.favourite,
      mediaIds: [],
      distanceKm,
      createdAt: now,
      updatedAt: now,
    };

    updateData((prev) => ({ ...prev, travelPlaces: [fresh, ...prev.travelPlaces] }));
    setSelectedPlaceId(fresh.id);
    setAddModalOpen(false);
    setForm((f) => ({ ...f, name: '', city: '', country: '', description: '', memories: '' }));
  };

  const handleAttachMediaToSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedPlace || !e.target.files?.length) return;
    const files = Array.from(e.target.files);
    const newIds: string[] = [];
    for (const file of files) {
      const id = await saveMediaFile(file, file.name, file.type, user?.id);
      newIds.push(id);
    }
    updateData((prev) => ({
      ...prev,
      travelPlaces: prev.travelPlaces.map((p) =>
        p.id === selectedPlace.id
          ? { ...p, mediaIds: [...p.mediaIds, ...newIds], updatedAt: new Date().toISOString() }
          : p
      ),
    }));
    e.target.value = '';
  };

  const resolvePresetBanner = (preset?: string) => {
    if (preset === 'bmw-m4-dream') return bmwM4DreamImg;
    if (preset === 'dream-horizon') return dreamHorizonImg;
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-sky-400">
            CESIUMJS INTERACTIVE 3D EARTH
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight">Travel Memories &amp; World Vault</h1>
          <p className="text-xs text-slate-400">
            Manually curated journeys, dream destinations, flight arcs, and georeferenced photo memories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5 text-xs">
            {[
              { id: 'globe' as const, label: '3D Earth', icon: <Globe2 className="h-3.5 w-3.5" /> },
              { id: 'timeline' as const, label: 'Timeline', icon: <Compass className="h-3.5 w-3.5" /> },
              { id: 'gallery' as const, label: 'Gallery', icon: <ImageIcon className="h-3.5 w-3.5" /> },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveSubView(v.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                  activeSubView === v.id ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400'
                }`}
              >
                {v.icon}
                {v.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setRecapIdx(0);
              setRecapOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2B76E]/35 bg-[#E2B76E]/10 px-3.5 py-2 text-xs font-medium text-[#E2B76E] hover:bg-[#E2B76E]/20"
          >
            <Film className="h-3.5 w-3.5" /> Yearly Recap
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" /> Add Destination
          </button>
        </div>
      </div>

      {/* 7 Travel Statistics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {[
          { label: 'Countries Visited', val: stats.countries, color: 'text-emerald-400' },
          { label: 'Cities Visited', val: stats.cities, color: 'text-sky-400' },
          { label: 'Locations Saved', val: stats.totalSaved, color: 'text-slate-100' },
          { label: 'Total Trips', val: stats.totalTrips, color: 'text-emerald-300' },
          { label: 'Distance Travelled', val: `${stats.totalDistance.toLocaleString('en-IN')} km`, color: 'text-[#E2B76E]' },
          { label: 'Favourites', val: stats.favourites, color: 'text-rose-400' },
          { label: `Visited in ${currentYear}`, val: stats.thisYear, color: 'text-sky-300' },
        ].map((st) => (
          <Card key={st.label} className="p-3.5">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">{st.label}</p>
            <p className={`mt-1 font-mono text-lg font-bold ${st.color}`}>{st.val}</p>
          </Card>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search countries, cities, or saved places..."
            className="os-input w-full py-2 pl-9 pr-3 text-xs"
          />
        </div>

        {(
          [
            { id: 'ALL', label: 'All Pins' },
            { id: 'VISITED', label: 'Visited' },
            { id: 'WANT_TO_VISIT', label: 'Want to Visit' },
            { id: 'DREAM', label: 'Dream Destinations' },
          ] as Array<{ id: 'ALL' | TravelCategory; label: string }>
        ).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategoryFilter(c.id)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              categoryFilter === c.id
                ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                : 'border-white/10 bg-white/[0.03] text-slate-400'
            }`}
          >
            {c.label}
          </button>
        ))}

        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="os-input px-3 py-1.5 text-xs"
        >
          <option value="ALL">All Years</option>
          {stats.years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <select
          value={collectionFilter}
          onChange={(e) => setCollectionFilter(e.target.value)}
          className="os-input px-3 py-1.5 text-xs"
        >
          <option value="ALL">All Collections</option>
          {stats.collections.map((col) => (
            <option key={col} value={col}>{col}</option>
          ))}
        </select>
      </div>

      {activeSubView === 'globe' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive 3D Earth Viewport */}
          <Card className="relative lg:col-span-8 h-[460px] sm:h-[580px] p-2 overflow-hidden">
            {lightweightGlobe ? (
              <ThreeFallbackGlobe
                places={filteredPlaces}
                selectedPlaceId={selectedPlace?.id}
                onSelectPlace={(p) => setSelectedPlaceId(p.id)}
              />
            ) : (
              <CesiumEarth
                places={filteredPlaces}
                selectedPlace={selectedPlace}
                homeLat={data.profile.homeLat}
                homeLng={data.profile.homeLng}
                autoRotate={autoRotate}
                showRoutes={showRoutes}
                onSelectPlace={(p) => setSelectedPlaceId(p.id)}
              />
            )}

            {/* Floating Earth Controls */}
            <div className="absolute left-4 top-4 z-10 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                className="os-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-medium hover:bg-white/15"
              >
                {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoRotate ? 'Pause Spin' : 'Auto Spin'}
              </button>
              <button
                type="button"
                onClick={() => setShowRoutes((r) => !r)}
                className={`os-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-medium ${
                  showRoutes ? 'text-sky-300' : 'text-slate-400'
                }`}
              >
                <Route className="h-3 w-3" /> Routes
              </button>
              {selectedPlace && (
                <button
                  type="button"
                  onClick={() => setSelectedPlaceId(null)}
                  className="os-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-medium text-[#E2B76E]"
                >
                  <RotateCcw className="h-3 w-3" /> Space View
                </button>
              )}
              <button
                type="button"
                onClick={() => setLightweightGlobe((v) => !v)}
                className="os-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-medium text-slate-300"
                title="Switch between Cesium Satellite Earth and Lightweight 3D Globe"
              >
                <Layers className="h-3 w-3" /> {lightweightGlobe ? 'Satellite Earth' : 'Lite Globe'}
              </button>
            </div>

            {/* Category Legend */}
            <div className="os-glass absolute bottom-4 right-4 z-10 flex items-center gap-3 rounded-xl px-3 py-1.5 text-[10px]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> Visited
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Wishlist
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#E2B76E]" /> Dream
              </span>
            </div>
          </Card>

          {/* Right Panel: Selected Memory Detail OR Places List */}
          <Card className="lg:col-span-4 flex h-[580px] flex-col overflow-hidden p-4">
            <AnimatePresence mode="wait">
              {selectedPlace ? (
                <motion.div
                  key={selectedPlace.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  className="flex h-full flex-col overflow-y-auto pr-1 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 font-mono text-[10px] ${
                          selectedPlace.category === 'VISITED'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : selectedPlace.category === 'DREAM'
                              ? 'bg-[#E2B76E]/15 text-[#E2B76E]'
                              : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {selectedPlace.category.replace(/_/g, ' ')}
                      </span>
                      <h3 className="mt-1.5 font-display text-lg font-bold">{selectedPlace.name}</h3>
                      <p className="text-xs text-slate-400">
                        {selectedPlace.city}, {selectedPlace.country}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPlaceId(null)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {resolvePresetBanner(selectedPlace.presetImage) && (
                    <img
                      src={resolvePresetBanner(selectedPlace.presetImage)!}
                      alt={selectedPlace.name}
                      className="h-36 w-full rounded-xl object-cover"
                    />
                  )}

                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="rounded-xl bg-white/[0.03] p-2.5">
                      <p className="text-[10px] text-slate-500">COORDINATES</p>
                      <p className="mt-0.5">{selectedPlace.lat.toFixed(3)}, {selectedPlace.lng.toFixed(3)}</p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] p-2.5">
                      <p className="text-[10px] text-slate-500">DATE / DISTANCE</p>
                      <p className="mt-0.5">{selectedPlace.visitDate || 'Planned'} · {selectedPlace.distanceKm} km</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <p className="font-semibold text-slate-300">Description &amp; Memories</p>
                    <p className="leading-relaxed text-slate-400">{selectedPlace.description}</p>
                    <textarea
                      rows={4}
                      value={selectedPlace.memories}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          travelPlaces: prev.travelPlaces.map((p) =>
                            p.id === selectedPlace.id
                              ? { ...p, memories: e.target.value, updatedAt: new Date().toISOString() }
                              : p
                          ),
                        }))
                      }
                      placeholder="Write personal travel memories..."
                      className="os-input w-full p-3 text-xs"
                    />
                  </div>

                  {/* Photos & Videos attached to this pin */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">
                        Memory Media ({selectedPlace.mediaIds.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => mediaInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-[11px] text-sky-300 hover:bg-sky-500/25"
                      >
                        <Camera className="h-3.5 w-3.5" /> Add Photo/Video
                      </button>
                      <input
                        ref={mediaInputRef}
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        onChange={handleAttachMediaToSelected}
                        className="hidden"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedPlace.mediaIds.map((mid) => (
                        <div key={mid} className="overflow-hidden rounded-xl border border-white/10">
                          <MediaViewer mediaId={mid} kind="image" className="h-24 w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          travelPlaces: prev.travelPlaces.map((p) =>
                            p.id === selectedPlace.id ? { ...p, favourite: !p.favourite } : p
                          ),
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${
                        selectedPlace.favourite ? 'bg-rose-500/15 text-rose-300' : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${selectedPlace.favourite ? 'fill-rose-400' : ''}`} />
                      {selectedPlace.favourite ? 'Favourited' : 'Favourite'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateData((prev) => ({
                          ...prev,
                          travelPlaces: prev.travelPlaces.filter((p) => p.id !== selectedPlace.id),
                        }));
                        setSelectedPlaceId(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex h-full flex-col"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                    <h3 className="font-display text-sm font-semibold">
                      Saved Locations ({filteredPlaces.length})
                    </h3>
                    <span className="text-[11px] text-slate-400">Select to fly Earth</span>
                  </div>
                  <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                    {filteredPlaces.map((place) => (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => setSelectedPlaceId(place.id)}
                        className="flex w-full items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-3 text-left transition hover:border-sky-400/35 hover:bg-white/[0.04]"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <MapPin
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              place.category === 'VISITED'
                                ? 'text-emerald-400'
                                : place.category === 'DREAM'
                                  ? 'text-[#E2B76E]'
                                  : 'text-sky-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{place.name}</p>
                            <p className="truncate text-[11px] text-slate-400">
                              {place.city}, {place.country} · {place.collectionName}
                            </p>
                          </div>
                        </div>
                        <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-500">
                          {place.visitDate || place.category.slice(0, 5)}
                        </span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </div>
      )}

      {activeSubView === 'timeline' && (
        <Card className="space-y-4">
          <h3 className="font-display text-lg font-semibold">Chronological Travel Timeline</h3>
          <div className="relative space-y-4 border-l border-white/15 pl-6">
            {filteredPlaces
              .slice()
              .sort((a, b) => (b.visitDate || '9999').localeCompare(a.visitDate || '9999'))
              .map((p) => (
                <div key={p.id} className="relative rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <span className="absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2 border-[#090B10] bg-sky-400" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] text-sky-400">
                        {p.visitDate || p.category.replace(/_/g, ' ')}
                      </span>
                      <h4 className="font-display text-base font-bold">{p.name}</h4>
                      <p className="text-xs text-slate-400">{p.city}, {p.country} · {p.distanceKm} km from home</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlaceId(p.id);
                        setActiveSubView('globe');
                      }}
                      className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-300 hover:bg-sky-500/20"
                    >
                      Fly to Location
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-slate-300">{p.memories || p.description}</p>
                </div>
              ))}
          </div>
        </Card>
      )}

      {activeSubView === 'gallery' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlaces.map((p) => {
            const presetImg = resolvePresetBanner(p.presetImage);
            return (
              <Card
                key={p.id}
                onClick={() => {
                  setSelectedPlaceId(p.id);
                  setActiveSubView('globe');
                }}
                className="overflow-hidden p-0"
              >
                <div className="relative h-44 w-full bg-white/[0.03]">
                  {p.mediaIds[0] ? (
                    <MediaViewer mediaId={p.mediaIds[0]} kind="image" className="h-full w-full object-cover" />
                  ) : presetImg ? (
                    <img src={presetImg} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-500">
                      <Globe2 className="h-8 w-8 opacity-40" />
                    </div>
                  )}
                  <span className="absolute right-3 top-3 rounded-lg bg-black/65 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur">
                    {p.city}, {p.country}
                  </span>
                </div>
                <div className="p-4">
                  <h4 className="font-display text-sm font-bold">{p.name}</h4>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{p.memories || p.description}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Destination Modal */}
      <Modal open={addModalOpen} onClose={() => setAddModalOpen(false)} title="Save Place to 3D Earth" subtitle="Manual destination pin — zero fake GPS tracking">
        <form onSubmit={handleAddPlace} className="space-y-4">
          <div className="flex gap-2">
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Destination name (e.g., Lake Como Villa Balbianello)"
              className="os-input flex-1 px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleLookupDestination}
              className="rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-2 text-xs font-medium text-sky-300"
            >
              Find Coords
            </button>
          </div>
          {geocodingStatus && <p className="text-[11px] text-sky-300">{geocodingStatus}</p>}

          <div className="grid grid-cols-2 gap-3">
            <input
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              placeholder="City"
              className="os-input px-3 py-2 text-xs"
            />
            <input
              value={form.country}
              onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
              placeholder="Country"
              className="os-input px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input
              required
              value={form.lat}
              onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))}
              placeholder="Latitude"
              className="os-input px-3 py-2 font-mono text-xs"
            />
            <input
              required
              value={form.lng}
              onChange={(e) => setForm((f) => ({ ...f, lng: e.target.value }))}
              placeholder="Longitude"
              className="os-input px-3 py-2 font-mono text-xs"
            />
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as TravelCategory }))}
              className="os-input px-2.5 py-2 text-xs"
            >
              <option value="VISITED">Visited</option>
              <option value="WANT_TO_VISIT">Want to Visit</option>
              <option value="DREAM">Dream Destination</option>
            </select>
            <input
              type="date"
              value={form.visitDate}
              onChange={(e) => setForm((f) => ({ ...f, visitDate: e.target.value }))}
              className="os-input px-2.5 py-2 text-xs"
            />
          </div>

          <input
            value={form.collectionName}
            onChange={(e) => setForm((f) => ({ ...f, collectionName: e.target.value }))}
            placeholder="Collection name (e.g., Alpine Grand Tour)"
            className="os-input w-full px-3 py-2 text-xs"
          />

          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Travel description..."
            className="os-input w-full px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            value={form.memories}
            onChange={(e) => setForm((f) => ({ ...f, memories: e.target.value }))}
            placeholder="Personal memory..."
            className="os-input w-full px-3 py-2 text-xs"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 text-xs text-slate-400">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950">
              Pin to 3D Earth
            </button>
          </div>
        </form>
      </Modal>

      {/* Animated Yearly Travel Recap Modal */}
      <Modal open={recapOpen} onClose={() => setRecapOpen(false)} title="Animated Travel Recap" maxWidth="max-w-2xl">
        <div className="space-y-5 text-center">
          {stats.visited.length === 0 ? (
            <p className="py-12 text-xs text-slate-400">Add visited places to generate your animated travel recap.</p>
          ) : (
            <>
              <motion.div
                key={recapIdx}
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-sky-500/10 via-[#10141D] to-[#E2B76E]/10 p-8 space-y-3"
              >
                <Sparkles className="mx-auto h-7 w-7 text-[#E2B76E]" />
                <p className="font-mono text-xs text-sky-400">
                  STOP {recapIdx + 1} OF {stats.visited.length} · {stats.visited[recapIdx]?.visitDate || 'SAVED'}
                </p>
                <h3 className="font-display text-2xl font-bold">{stats.visited[recapIdx]?.name}</h3>
                <p className="text-sm text-slate-300">
                  {stats.visited[recapIdx]?.city}, {stats.visited[recapIdx]?.country} · {stats.visited[recapIdx]?.distanceKm} km from home
                </p>
                <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-400">
                  &ldquo;{stats.visited[recapIdx]?.memories || stats.visited[recapIdx]?.description}&rdquo;
                </p>
              </motion.div>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRecapIdx((i) => (i - 1 + stats.visited.length) % stats.visited.length)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs hover:bg-white/5"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = stats.visited[recapIdx];
                    if (p) {
                      setSelectedPlaceId(p.id);
                      setRecapOpen(false);
                      setActiveSubView('globe');
                    }
                  }}
                  className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950"
                >
                  Fly Here on 3D Earth
                </button>
                <button
                  type="button"
                  onClick={() => setRecapIdx((i) => (i + 1) % stats.visited.length)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs hover:bg-white/5"
                >
                  Next Stop
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};
