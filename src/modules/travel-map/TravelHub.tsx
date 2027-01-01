import React, { useRef, useState } from 'react';
import exifr from 'exifr';
import {
  CheckSquare,
  Globe2,
  Luggage,
  MapPin,
  Plane,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { formatINR, haversineKm, todayISO, uid } from '../../utils/formatters';
import { Card } from '../../components/ui/Primitives';
import { TravelModule } from './TravelModule';

type TravelTab = 'earth' | 'trips' | 'packing' | 'photo-gps';

export const TravelHub: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [tab, setTab] = useState<TravelTab>('earth');

  // 23. Trip Planner
  const [tpTitle, setTpTitle] = useState('');
  const [tpDest, setTpDest] = useState('');
  const [tpStart, setTpStart] = useState('2027-06-01');
  const [tpEnd, setTpEnd] = useState('2027-06-07');
  const [tpBudget, setTpBudget] = useState('120000');
  const [actDrafts, setActDrafts] = useState<Record<string, string>>({});

  // 24. Packing Checklist
  const [pkName, setPkName] = useState('');
  const [pkType, setPkType] = useState('Leisure');
  const [itemDrafts, setItemDrafts] = useState<Record<string, string>>({});

  // 25. Photo Location Extractor
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoMediaId, setPhotoMediaId] = useState<string | undefined>();
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [extName, setExtName] = useState('');
  const [extCity, setExtCity] = useState('');
  const [extCountry, setExtCountry] = useState('');
  const [extLat, setExtLat] = useState('');
  const [extLng, setExtLng] = useState('');

  const handlePhotoExif = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoPreviewUrl(URL.createObjectURL(file));
    const mediaId = await saveMediaFile(file, file.name, file.type, user?.id);
    setPhotoMediaId(mediaId);
    setExtName(file.name.replace(/\.[^.]+$/, ''));

    try {
      const gps = await exifr.gps(file);
      if (gps && typeof gps.latitude === 'number' && typeof gps.longitude === 'number') {
        setExtLat(gps.latitude.toFixed(5));
        setExtLng(gps.longitude.toFixed(5));
        setGpsStatus(`EXIF GPS extracted: ${gps.latitude.toFixed(4)}, ${gps.longitude.toFixed(4)}`);
      } else {
        setGpsStatus('No EXIF GPS metadata found in this image. Please enter or pick coordinates manually below.');
      }
    } catch {
      setGpsStatus('Could not read EXIF metadata. Please enter coordinates manually below.');
    }
    e.target.value = '';
  };

  const pinExtractedPhotoToEarth = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(extLat);
    const lng = parseFloat(extLng);
    if (!extName.trim() || Number.isNaN(lat) || Number.isNaN(lng)) return;
    const now = new Date().toISOString();
    const dist = haversineKm(data.profile.homeLat, data.profile.homeLng, lat, lng);
    updateData((p) => ({
      ...p,
      travelPlaces: [
        {
          id: uid('tr'),
          name: extName.trim(),
          city: extCity.trim() || extName.trim(),
          country: extCountry.trim() || 'India',
          lat,
          lng,
          category: 'VISITED',
          visitDate: todayISO(),
          description: 'Pinned via Photo Location Extractor.',
          memories: 'Geotagged photo memory.',
          collectionName: 'Photo Memories',
          favourite: false,
          mediaIds: photoMediaId ? [photoMediaId] : [],
          distanceKm: dist,
          createdAt: now,
          updatedAt: now,
        },
        ...p.travelPlaces,
      ],
    }));
    setGpsStatus('Saved to 3D Travel Map! Switch to 3D Earth to fly there.');
    setTab('earth');
  };

  return (
    <div className="space-y-6">
      {/* Ocean Blue Colour Identity Banner */}
      <div className="os-card border-sky-500/30 bg-gradient-to-r from-sky-500/20 via-cyan-500/10 to-blue-500/10 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-cyan-300">
              TRAVEL &amp; 3D EARTH · OCEAN BLUE SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              3D Earth Atlas, Trip Planner, Packing &amp; Photo GPS Extractor
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'earth' as const, label: '3D Earth Map', icon: <Globe2 className="h-3.5 w-3.5" /> },
              { id: 'trips' as const, label: '23 Trip Planner', icon: <Plane className="h-3.5 w-3.5" /> },
              { id: 'packing' as const, label: '24 Packing Lists', icon: <Luggage className="h-3.5 w-3.5" /> },
              { id: 'photo-gps' as const, label: '25 Photo GPS', icon: <MapPin className="h-3.5 w-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition ${
                  tab === item.id
                    ? 'bg-sky-500 text-slate-950 font-semibold shadow-lg shadow-sky-500/25'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'earth' && <TravelModule />}

      {/* 23. TRIP PLANNER */}
      {tab === 'trips' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3 border-sky-500/25">
            <h2 className="font-display text-lg font-semibold text-cyan-200">Create Trip Itinerary</h2>
            <input value={tpTitle} onChange={(e) => setTpTitle(e.target.value)} placeholder="Trip name..." className="os-input w-full px-3 py-2 text-xs" />
            <input value={tpDest} onChange={(e) => setTpDest(e.target.value)} placeholder="Destination(s)..." className="os-input w-full px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={tpStart} onChange={(e) => setTpStart(e.target.value)} className="os-input px-3 py-2 text-xs" />
              <input type="date" value={tpEnd} onChange={(e) => setTpEnd(e.target.value)} className="os-input px-3 py-2 text-xs" />
            </div>
            <input type="number" value={tpBudget} onChange={(e) => setTpBudget(e.target.value)} placeholder="Budget ₹ INR" className="os-input w-full px-3 py-2 font-mono text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!tpTitle.trim()) return;
                updateData((p) => ({
                  ...p,
                  tripPlans: [
                    { id: uid('tp'), title: tpTitle.trim(), destination: tpDest, startDate: tpStart, endDate: tpEnd, budgetInr: Number(tpBudget) || 0, spentInr: 0, activities: [] },
                    ...p.tripPlans,
                  ],
                }));
                setTpTitle(''); setTpDest('');
              }}
              className="w-full rounded-xl bg-sky-500 py-2.5 text-xs font-semibold text-slate-950"
            >
              Create Trip Plan
            </button>
          </Card>

          <div className="lg:col-span-8 space-y-4">
            {data.tripPlans.map((tp) => (
              <Card key={tp.id} className="space-y-3 border-sky-500/20 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold">{tp.title}</h3>
                    <p className="text-cyan-300">{tp.destination} · {tp.startDate} → {tp.endDate}</p>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-sky-300">
                      Budget: {formatINR(tp.budgetInr)}
                    </span>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, tripPlans: p.tripPlans.filter((x) => x.id !== tp.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {tp.activities.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => updateData((p) => ({
                        ...p,
                        tripPlans: p.tripPlans.map((x) => x.id === tp.id ? { ...x, activities: x.activities.map((act) => act.id === a.id ? { ...act, done: !act.done } : act) } : x),
                      }))}
                      className="flex w-full items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-left"
                    >
                      <CheckSquare className={`h-3.5 w-3.5 ${a.done ? 'text-emerald-400' : 'text-slate-500'}`} />
                      <span className="font-mono text-[10px] text-cyan-300">{a.day}</span>
                      <span className={a.done ? 'line-through text-slate-500' : ''}>{a.title}</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <input
                    value={actDrafts[tp.id] || ''}
                    onChange={(e) => setActDrafts((d) => ({ ...d, [tp.id]: e.target.value }))}
                    placeholder="Add itinerary activity..."
                    className="os-input flex-1 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = actDrafts[tp.id]?.trim();
                      if (!val) return;
                      updateData((p) => ({
                        ...p,
                        tripPlans: p.tripPlans.map((x) => x.id === tp.id ? { ...x, activities: [...x.activities, { id: uid('tpa'), day: `Day ${x.activities.length + 1}`, title: val, done: false }] } : x),
                      }));
                      setActDrafts((d) => ({ ...d, [tp.id]: '' }));
                    }}
                    className="rounded-lg bg-sky-500/20 px-3 py-1.5 font-semibold text-sky-300"
                  >
                    + Activity
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 24. PACKING CHECKLIST */}
      {tab === 'packing' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap gap-2">
            <input value={pkName} onChange={(e) => setPkName(e.target.value)} placeholder="Checklist name (e.g., Business Flight Pack)" className="os-input flex-1 min-w-[200px] px-3 py-2 text-xs" />
            <input value={pkType} onChange={(e) => setPkType(e.target.value)} placeholder="Trip type" className="os-input w-40 px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!pkName.trim()) return;
                updateData((p) => ({
                  ...p,
                  packingLists: [{ id: uid('pk'), name: pkName.trim(), tripType: pkType, items: [] }, ...p.packingLists],
                }));
                setPkName('');
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> New List
            </button>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.packingLists.map((pk) => {
              const packed = pk.items.filter((i) => i.packed).length;
              return (
                <Card key={pk.id} className="space-y-3 border-sky-500/20 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold">{pk.name}</h3>
                      <p className="text-slate-400">{pk.tripType} · {packed}/{pk.items.length} packed</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateData((p) => ({
                        ...p,
                        packingLists: p.packingLists.map((x) => x.id === pk.id ? { ...x, items: x.items.map((i) => ({ ...i, packed: false })) } : x),
                      }))}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-slate-300"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {pk.items.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => updateData((p) => ({
                          ...p,
                          packingLists: p.packingLists.map((x) => x.id === pk.id ? { ...x, items: x.items.map((i) => i.id === it.id ? { ...i, packed: !i.packed } : i) } : x),
                        }))}
                        className="flex w-full items-center gap-2 rounded-lg bg-white/[0.02] px-3 py-1.5 text-left"
                      >
                        <CheckSquare className={`h-3.5 w-3.5 ${it.packed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <span className={it.packed ? 'line-through text-slate-500' : ''}>{it.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={itemDrafts[pk.id] || ''}
                      onChange={(e) => setItemDrafts((d) => ({ ...d, [pk.id]: e.target.value }))}
                      placeholder="Add packing item..."
                      className="os-input flex-1 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = itemDrafts[pk.id]?.trim();
                        if (!val) return;
                        updateData((p) => ({
                          ...p,
                          packingLists: p.packingLists.map((x) => x.id === pk.id ? { ...x, items: [...x.items, { id: uid('pki'), label: val, packed: false }] } : x),
                        }));
                        setItemDrafts((d) => ({ ...d, [pk.id]: '' }));
                      }}
                      className="rounded-lg bg-sky-500/20 px-3 py-1.5 font-semibold text-sky-300"
                    >
                      Add
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* 25. PHOTO LOCATION EXTRACTOR */}
      {tab === 'photo-gps' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-4 border-sky-500/25">
            <h2 className="font-display text-lg font-semibold text-cyan-200">Photo EXIF GPS Extractor</h2>
            <p className="text-xs text-slate-400">
              Upload any camera/phone photo. CARPEDIUM reads GPS coordinates locally in your browser without sending photos to third-party APIs.
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sky-400/35 bg-sky-500/5 py-8 text-xs font-semibold text-sky-300 hover:bg-sky-500/10"
            >
              <Upload className="h-5 w-5" /> Select Photograph (.jpg, .png, .heic)
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoExif} className="hidden" />
            {photoPreviewUrl && (
              <img src={photoPreviewUrl} alt="Uploaded preview" className="max-h-56 w-full rounded-xl object-cover" />
            )}
            {gpsStatus && (
              <p className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3 text-xs text-sky-200">{gpsStatus}</p>
            )}
          </Card>

          <Card className="lg:col-span-7 space-y-4">
            <h3 className="font-display text-base font-semibold">Pin Location to 3D Travel Earth</h3>
            <form onSubmit={pinExtractedPhotoToEarth} className="space-y-3 text-xs">
              <input required value={extName} onChange={(e) => setExtName(e.target.value)} placeholder="Location / Memory Name..." className="os-input w-full px-3 py-2" />
              <div className="grid grid-cols-2 gap-3">
                <input value={extCity} onChange={(e) => setExtCity(e.target.value)} placeholder="City" className="os-input px-3 py-2" />
                <input value={extCountry} onChange={(e) => setExtCountry(e.target.value)} placeholder="Country" className="os-input px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required value={extLat} onChange={(e) => setExtLat(e.target.value)} placeholder="Latitude (e.g., 46.6863)" className="os-input px-3 py-2 font-mono" />
                <input required value={extLng} onChange={(e) => setExtLng(e.target.value)} placeholder="Longitude (e.g., 7.8632)" className="os-input px-3 py-2 font-mono" />
              </div>
              <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2.5 font-semibold text-slate-950">
                Pin Photo Memory onto 3D Earth
              </button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
