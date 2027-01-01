import React, { useState } from 'react';
import {
  CheckSquare,
  FileText,
  ArrowDownLeft,
  ArrowUpRight,
  MapPin,
  Target,
} from 'lucide-react';
import { Modal } from '../ui/Primitives';
import { useLifeOS } from '../../hooks/useLifeOS';
import { haversineKm, todayISO, uid } from '../../utils/formatters';
import type { IdeaStage, NoteCategory, PaymentMethod, TaskPriority, TravelCategory } from '../../types/lifeos';

type QuickTab = 'task' | 'note' | 'expense' | 'income' | 'memory' | 'goal';

export const QuickAddModal: React.FC<{
  open: boolean;
  onClose: () => void;
  initialTab?: QuickTab;
}> = ({ open, onClose, initialTab = 'task' }) => {
  const { data, updateData, setActiveModule } = useLifeOS();
  const [tab, setTab] = useState<QuickTab>(initialTab);

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDate, setTaskDate] = useState(todayISO());
  const [taskCategory, setTaskCategory] = useState('Personal');

  // Note state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('Quick Note');
  const [noteStage, setNoteStage] = useState<IdeaStage>('RAW IDEA');

  // Finance state
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Food & Dining');
  const [txMethod, setTxMethod] = useState<PaymentMethod>('UPI');
  const [txDate, setTxDate] = useState(todayISO());

  // Travel memory state
  const [placeName, setPlaceName] = useState('');
  const [placeCity, setPlaceCity] = useState('');
  const [placeCountry, setPlaceCountry] = useState('');
  const [placeLat, setPlaceLat] = useState('46.6863');
  const [placeLng, setPlaceLng] = useState('7.8632');
  const [placeCategory, setPlaceCategory] = useState<TravelCategory>('VISITED');
  const [placeMemory, setPlaceMemory] = useState('');

  // Goal / Dream state
  const [dreamTitle, setDreamTitle] = useState('');
  const [dreamDesc, setDreamDesc] = useState('');
  const [dreamAmount, setDreamAmount] = useState('');
  const [dreamDate, setDreamDate] = useState('2028-12-31');

  const tabs: Array<{ id: QuickTab; label: string; icon: React.ReactNode }> = [
    { id: 'task', label: 'Task', icon: <CheckSquare className="h-3.5 w-3.5" /> },
    { id: 'note', label: 'Note', icon: <FileText className="h-3.5 w-3.5" /> },
    { id: 'expense', label: 'Expense', icon: <ArrowUpRight className="h-3.5 w-3.5 text-rose-400" /> },
    { id: 'income', label: 'Income', icon: <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" /> },
    { id: 'memory', label: 'Memory', icon: <MapPin className="h-3.5 w-3.5 text-sky-400" /> },
    { id: 'goal', label: 'Goal', icon: <Target className="h-3.5 w-3.5 text-[#E2B76E]" /> },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();

    if (tab === 'task' && taskTitle.trim()) {
      updateData((prev) => ({
        ...prev,
        tasks: [
          {
            id: uid('tsk'),
            title: taskTitle.trim(),
            priority: taskPriority,
            dueDate: taskDate,
            recurrence: 'none',
            category: taskCategory,
            subtasks: [],
            completed: false,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.tasks,
        ],
      }));
      setTaskTitle('');
      onClose();
      return;
    }

    if (tab === 'note' && noteTitle.trim()) {
      updateData((prev) => ({
        ...prev,
        notes: [
          {
            id: uid('nt'),
            title: noteTitle.trim(),
            content: noteContent.trim(),
            category: noteCategory,
            tags: [],
            stage: noteStage,
            favourite: false,
            archived: false,
            mediaIds: [],
            createdAt: now,
            updatedAt: now,
          },
          ...prev.notes,
        ],
      }));
      setNoteTitle('');
      setNoteContent('');
      onClose();
      return;
    }

    if ((tab === 'expense' || tab === 'income') && txTitle.trim() && Number(txAmount) > 0) {
      updateData((prev) => ({
        ...prev,
        transactions: [
          {
            id: uid('tx'),
            type: tab,
            title: txTitle.trim(),
            amount: Number(txAmount),
            category: tab === 'income' ? (txCategory === 'Food & Dining' ? 'Salary & Consulting' : txCategory) : txCategory,
            paymentMethod: txMethod,
            date: txDate,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.transactions,
        ],
      }));
      setTxTitle('');
      setTxAmount('');
      onClose();
      return;
    }

    if (tab === 'memory' && placeName.trim()) {
      const lat = parseFloat(placeLat) || 0;
      const lng = parseFloat(placeLng) || 0;
      const dist = haversineKm(data.profile.homeLat, data.profile.homeLng, lat, lng);
      updateData((prev) => ({
        ...prev,
        travelPlaces: [
          {
            id: uid('tr'),
            name: placeName.trim(),
            city: placeCity.trim() || placeName.trim(),
            country: placeCountry.trim() || 'Unknown',
            lat,
            lng,
            category: placeCategory,
            visitDate: placeCategory === 'VISITED' ? todayISO() : undefined,
            description: placeMemory.trim(),
            memories: placeMemory.trim(),
            collectionName: 'Personal Journeys',
            favourite: false,
            mediaIds: [],
            distanceKm: dist,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.travelPlaces,
        ],
      }));
      setPlaceName('');
      setPlaceMemory('');
      setActiveModule('travel');
      onClose();
      return;
    }

    if (tab === 'goal' && dreamTitle.trim()) {
      updateData((prev) => ({
        ...prev,
        dreams: [
          {
            id: uid('drm'),
            title: dreamTitle.trim(),
            description: dreamDesc.trim() || 'Personal milestone added from Quick Add.',
            category: 'Personal Goal',
            targetAmount: dreamAmount ? Number(dreamAmount) : undefined,
            currentSaved: 0,
            currency: prev.profile.currency || 'INR',
            targetDate: dreamDate,
            progress: 0,
            milestones: [],
            actionSteps: [],
            completed: false,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.dreams,
        ],
      }));
      setDreamTitle('');
      setDreamDesc('');
      setDreamAmount('');
      onClose();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick Capture" subtitle="Instantly saved to your Life OS vault">
      <div className="mb-5 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              tab === t.id
                ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                : 'bg-white/5 text-slate-400 border border-transparent hover:bg-white/10'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {tab === 'task' && (
          <>
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="What needs your focus?"
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className="os-input px-3 py-2 text-xs"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="critical">Critical</option>
              </select>
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="os-input px-3 py-2 text-xs"
              />
              <input
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value)}
                placeholder="Category"
                className="os-input px-3 py-2 text-xs"
              />
            </div>
          </>
        )}

        {tab === 'note' && (
          <>
            <input
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Idea or note title..."
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={noteCategory}
                onChange={(e) => setNoteCategory(e.target.value as NoteCategory)}
                className="os-input px-3 py-2 text-xs"
              >
                <option value="Quick Note">Quick Note</option>
                <option value="Content Creation">Content Creation</option>
                <option value="Instagram">Instagram</option>
                <option value="YouTube">YouTube</option>
                <option value="Business">Business</option>
                <option value="Future Project">Future Project</option>
              </select>
              <select
                value={noteStage}
                onChange={(e) => setNoteStage(e.target.value as IdeaStage)}
                className="os-input px-3 py-2 text-xs"
              >
                <option value="RAW IDEA">RAW IDEA</option>
                <option value="EXPLORING">EXPLORING</option>
                <option value="PLANNING">PLANNING</option>
                <option value="WORKING">WORKING</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>
            <textarea
              rows={4}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Capture the thought clearly..."
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
          </>
        )}

        {(tab === 'expense' || tab === 'income') && (
          <>
            <input
              required
              value={txTitle}
              onChange={(e) => setTxTitle(e.target.value)}
              placeholder={tab === 'expense' ? 'Expense title (e.g., Dinner, Fuel)' : 'Income source (e.g., Consulting)'}
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="number"
                min="1"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Amount in ₹ INR"
                className="os-input px-3.5 py-2.5 text-sm font-mono"
              />
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="os-input px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                placeholder="Category"
                className="os-input px-3 py-2 text-xs"
              />
              <select
                value={txMethod}
                onChange={(e) => setTxMethod(e.target.value as PaymentMethod)}
                className="os-input px-3 py-2 text-xs"
              >
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Cash">Cash</option>
                <option value="Investment">Investment</option>
              </select>
            </div>
          </>
        )}

        {tab === 'memory' && (
          <>
            <input
              required
              value={placeName}
              onChange={(e) => setPlaceName(e.target.value)}
              placeholder="Location name (e.g., Zermatt Alpine Ridge)"
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                value={placeCity}
                onChange={(e) => setPlaceCity(e.target.value)}
                placeholder="City"
                className="os-input px-3 py-2 text-xs"
              />
              <input
                value={placeCountry}
                onChange={(e) => setPlaceCountry(e.target.value)}
                placeholder="Country"
                className="os-input px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input
                value={placeLat}
                onChange={(e) => setPlaceLat(e.target.value)}
                placeholder="Latitude"
                className="os-input px-3 py-2 text-xs font-mono"
              />
              <input
                value={placeLng}
                onChange={(e) => setPlaceLng(e.target.value)}
                placeholder="Longitude"
                className="os-input px-3 py-2 text-xs font-mono"
              />
              <select
                value={placeCategory}
                onChange={(e) => setPlaceCategory(e.target.value as TravelCategory)}
                className="os-input px-3 py-2 text-xs"
              >
                <option value="VISITED">Visited</option>
                <option value="WANT_TO_VISIT">Want to Visit</option>
                <option value="DREAM">Dream</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={placeMemory}
              onChange={(e) => setPlaceMemory(e.target.value)}
              placeholder="Write your travel memory..."
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
          </>
        )}

        {tab === 'goal' && (
          <>
            <input
              required
              value={dreamTitle}
              onChange={(e) => setDreamTitle(e.target.value)}
              placeholder="Dream or goal title"
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={dreamAmount}
                onChange={(e) => setDreamAmount(e.target.value)}
                placeholder="Optional Target Amount (₹)"
                className="os-input px-3 py-2 text-xs font-mono"
              />
              <input
                type="date"
                value={dreamDate}
                onChange={(e) => setDreamDate(e.target.value)}
                className="os-input px-3 py-2 text-xs"
              />
            </div>
            <textarea
              rows={3}
              value={dreamDesc}
              onChange={(e) => setDreamDesc(e.target.value)}
              placeholder="Why does this dream matter to you?"
              className="os-input w-full px-3.5 py-2.5 text-sm"
            />
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-medium text-slate-400 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
          >
            Add to Life OS
          </button>
        </div>
      </form>
    </Modal>
  );
};
