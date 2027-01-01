import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  Square,
  Video,
  Camera,
  BookMarked,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Award,
  Sparkles,
  Volume2,
  ArrowLeftRight,
  Info,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useMediaCapture } from '../../hooks/useMediaRecorder';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { formatDuration, todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer, ProgressRing } from '../../components/ui/Primitives';
import type { FacialExerciseType } from '../../types/lifeos';

const DAILY_TOPICS = [
  'Describe a complex problem you solved recently in under two minutes.',
  'Explain what financial independence means to you without using clichés.',
  'Walk through your morning routine and how it shapes your focus.',
  'Pitch a business or software idea clearly to an executive investor.',
  'Share a mistake that taught you lasting discipline.',
  'Describe your dream trip to Switzerland or Japan with vivid sensory detail.',
];

const BODY_LANGUAGE_CHALLENGES = [
  'Keep shoulders relaxed and back straight during every seated hour today.',
  'Maintain warm, calm eye contact for 3 seconds when greeting someone.',
  'Use deliberate open-palm hand gestures when explaining an idea.',
  'Walk at an unhurried, grounded pace with chin level.',
  'Listen without interrupting for at least two full conversations.',
];

export const SelfImprovementModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'communication' | 'facial' | 'body'>('communication');

  // === A. COMMUNICATION STATE ===
  const audioCapture = useMediaCapture('audio');
  const [topicIdx, setTopicIdx] = useState(0);
  const [customTopic, setCustomTopic] = useState(DAILY_TOPICS[0]);
  const [confidenceScore, setConfidenceScore] = useState(8);
  const [fluencyScore, setFluencyScore] = useState(8);
  const [commNotes, setCommNotes] = useState('');
  const [savingAudio, setSavingAudio] = useState(false);

  // Vocabulary form
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExample, setNewExample] = useState('');

  // === B. FACIAL EXPRESSIONS STATE ===
  const videoCapture = useMediaCapture('video');
  const [exerciseType, setExerciseType] = useState<FacialExerciseType>('Natural Smiling');
  const [facialRating, setFacialRating] = useState(8);
  const [facialNotes, setFacialNotes] = useState('');
  const [savingVideo, setSavingVideo] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState<string>('');
  const [compareRightId, setCompareRightId] = useState<string>('');

  // === C. BODY LANGUAGE STATE ===
  const today = todayISO();
  const [blReportPeriod, setBlReportPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [blForm, setBlForm] = useState({
    sittingPosture: 8,
    standingPosture: 8,
    walkingConfidence: 8,
    handGestures: 7,
    eyeContact: 8,
    listeningBehaviour: 8,
    personalSpace: 8,
    dailyChallenge: BODY_LANGUAGE_CHALLENGES[0],
    challengeCompleted: true,
    notes: '',
  });

  const handleSaveAudioSession = async () => {
    setSavingAudio(true);
    try {
      let mediaId: string | undefined;
      if (audioCapture.recordedBlob) {
        mediaId = await saveMediaFile(
          audioCapture.recordedBlob,
          `speaking-${Date.now()}.webm`,
          audioCapture.recordedBlob.type,
          user?.id
        );
      }
      updateData((prev) => ({
        ...prev,
        communicationSessions: [
          {
            id: uid('cs'),
            date: new Date().toISOString(),
            topic: customTopic.trim() || DAILY_TOPICS[topicIdx],
            durationSec: audioCapture.durationSec || 60,
            confidenceScore,
            fluencyScore,
            notes: commNotes.trim(),
            audioMediaId: mediaId,
          },
          ...prev.communicationSessions,
        ],
      }));
      audioCapture.resetRecording();
      setCommNotes('');
    } finally {
      setSavingAudio(false);
    }
  };

  const handleAddVocabulary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newMeaning.trim()) return;
    updateData((prev) => ({
      ...prev,
      vocabulary: [
        {
          id: uid('voc'),
          word: newWord.trim(),
          meaning: newMeaning.trim(),
          example: newExample.trim(),
          mastered: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.vocabulary,
      ],
    }));
    setNewWord('');
    setNewMeaning('');
    setNewExample('');
  };

  const handleSaveVideoSession = async () => {
    setSavingVideo(true);
    try {
      let mediaId: string | undefined;
      if (videoCapture.recordedBlob) {
        mediaId = await saveMediaFile(
          videoCapture.recordedBlob,
          `facial-${Date.now()}.webm`,
          videoCapture.recordedBlob.type,
          user?.id
        );
      }
      updateData((prev) => ({
        ...prev,
        facialSessions: [
          {
            id: uid('fs'),
            date: new Date().toISOString(),
            exerciseType,
            durationSec: videoCapture.durationSec || 45,
            selfRating: facialRating,
            notes: facialNotes.trim(),
            videoMediaId: mediaId,
          },
          ...prev.facialSessions,
        ],
      }));
      videoCapture.resetRecording();
      setFacialNotes('');
    } finally {
      setSavingVideo(false);
    }
  };

  const handleSaveBodyLanguage = (e: React.FormEvent) => {
    e.preventDefault();
    updateData((prev) => ({
      ...prev,
      bodyLanguageLogs: [
        {
          id: uid('bl'),
          date: today,
          ...blForm,
        },
        ...prev.bodyLanguageLogs.filter((l) => l.date !== today),
      ],
    }));
  };

  const commWeeklyData = useMemo(() => {
    return data.communicationSessions
      .slice(0, 10)
      .reverse()
      .map((s) => ({
        date: s.date.slice(5, 10),
        Confidence: s.confidenceScore,
        Fluency: s.fluencyScore,
      }));
  }, [data.communicationSessions]);

  const bodyChartData = useMemo(() => {
    const limit = blReportPeriod === 'weekly' ? 7 : 30;
    return data.bodyLanguageLogs
      .slice(0, limit)
      .reverse()
      .map((l) => {
        const avg =
          (l.sittingPosture +
            l.standingPosture +
            l.walkingConfidence +
            l.handGestures +
            l.eyeContact +
            l.listeningBehaviour +
            l.personalSpace) /
          7;
        return {
          date: l.date.slice(5),
          Average: Number(avg.toFixed(1)),
          Posture: Number(((l.sittingPosture + l.standingPosture) / 2).toFixed(1)),
          EyeContact: l.eyeContact,
        };
      });
  }, [data.bodyLanguageLogs, blReportPeriod]);

  const leftCompare = data.facialSessions.find((s) => s.id === compareLeftId) || data.facialSessions[0];
  const rightCompare = data.facialSessions.find((s) => s.id === compareRightId) || data.facialSessions[1];

  return (
    <div className="space-y-6">
      {/* Module Header & Sub-Dashboard Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Self-Improvement Lab</h1>
          <p className="text-xs text-slate-400">
            Three dedicated training dashboards for Communication, Facial Presence, and Body Language.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-white/10 bg-white/[0.03] p-1">
          {[
            { id: 'communication' as const, label: 'A. Communication' },
            { id: 'facial' as const, label: 'B. Facial Expressions' },
            { id: 'body' as const, label: 'C. Body Language' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                activeTab === t.id
                  ? 'bg-sky-500 text-slate-950 font-semibold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ======================== A. COMMUNICATION SKILLS ======================== */}
        {activeTab === 'communication' && (
          <motion.div
            key="comm"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Voice Practice Recorder */}
              <Card className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-sky-400">
                      Daily English Speaking Practice
                    </span>
                    <h2 className="font-display text-lg font-semibold">Speaking Studio &amp; Timer</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (topicIdx + 1) % DAILY_TOPICS.length;
                      setTopicIdx(next);
                      setCustomTopic(DAILY_TOPICS[next]);
                    }}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs hover:bg-white/[0.08] transition"
                  >
                    Next Topic
                  </button>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400">Speaking Prompt</label>
                  <input
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    className="os-input mt-1 w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-center gap-3">
                    {!audioCapture.isRecording ? (
                      <button
                        type="button"
                        onClick={audioCapture.startRecording}
                        className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
                      >
                        <Mic className="h-4 w-4" /> Start Recording
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={audioCapture.stopRecording}
                        className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-400 transition animate-pulse"
                      >
                        <Square className="h-4 w-4" /> Stop ({formatDuration(audioCapture.durationSec)})
                      </button>
                    )}
                    <span className="font-mono text-lg font-semibold tabular-nums text-slate-200">
                      {formatDuration(audioCapture.durationSec)}
                    </span>
                  </div>

                  {audioCapture.error && (
                    <p className="text-xs text-amber-400">{audioCapture.error}</p>
                  )}
                </div>

                {audioCapture.recordedUrl && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <p className="mb-2 flex items-center gap-1.5 text-xs text-emerald-300">
                      <Volume2 className="h-3.5 w-3.5" /> Playback Recorded Session
                    </p>
                    <audio src={audioCapture.recordedUrl} controls className="w-full" />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Confidence Self-Rating</span>
                      <span className="font-mono font-semibold text-sky-400">{confidenceScore}/10</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={confidenceScore}
                      onChange={(e) => setConfidenceScore(Number(e.target.value))}
                      className="mt-2 w-full accent-sky-400"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Fluency Self-Assessment</span>
                      <span className="font-mono font-semibold text-emerald-400">{fluencyScore}/10</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={fluencyScore}
                      onChange={(e) => setFluencyScore(Number(e.target.value))}
                      className="mt-2 w-full accent-emerald-400"
                    />
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={commNotes}
                  onChange={(e) => setCommNotes(e.target.value)}
                  placeholder="Self-review notes: pacing, filler words, vocal clarity..."
                  className="os-input w-full px-3.5 py-2 text-xs"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingAudio}
                    onClick={handleSaveAudioSession}
                    className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition disabled:opacity-50"
                  >
                    {savingAudio ? 'Saving Session...' : 'Log Practice Session'}
                  </button>
                </div>
              </Card>

              {/* Weekly Progress Chart & Public Speaking Challenges */}
              <div className="lg:col-span-5 space-y-6">
                <Card>
                  <h3 className="mb-3 font-display text-sm font-semibold">Weekly Confidence &amp; Fluency</h3>
                  <div className="h-48 w-full">
                    {commWeeklyData.length === 0 ? (
                      <p className="py-12 text-center text-xs text-slate-400">Log a session to visualize progress.</p>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={commWeeklyData}>
                          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                          <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                          <YAxis domain={[0, 10]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
                          <Tooltip
                            contentStyle={{ background: '#10141D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '11px' }}
                          />
                          <Line type="monotone" dataKey="Confidence" stroke="#38BDF8" strokeWidth={2.5} dot={{ r: 3 }} />
                          <Line type="monotone" dataKey="Fluency" stroke="#34D399" strokeWidth={2.5} dot={{ r: 3 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </Card>

                <Card>
                  <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold">
                    <Award className="h-4 w-4 text-[#E2B76E]" /> Public Speaking Challenges
                  </h3>
                  <div className="space-y-2">
                    {data.speakingChallenges.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            speakingChallenges: prev.speakingChallenges.map((item) =>
                              item.id === ch.id
                                ? { ...item, completed: !item.completed, completedAt: !item.completed ? today : undefined }
                                : item
                            ),
                          }))
                        }
                        className="flex w-full items-start gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 text-left text-xs hover:border-white/15 transition"
                      >
                        {ch.completed ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <div>
                          <p className={`font-medium ${ch.completed ? 'line-through text-slate-500' : ''}`}>
                            {ch.title} ({ch.targetSeconds}s)
                          </p>
                          <p className="text-[11px] text-slate-400">{ch.prompt}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </Card>
              </div>
            </div>

            {/* Vocabulary Builder & Practice History */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card className="space-y-4">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold">
                  <BookMarked className="h-4 w-4 text-sky-400" /> Vocabulary Collection ({data.vocabulary.length})
                </h3>
                <form onSubmit={handleAddVocabulary} className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      required
                      value={newWord}
                      onChange={(e) => setNewWord(e.target.value)}
                      placeholder="New word (e.g., Perspicacious)"
                      className="os-input px-3 py-2 text-xs"
                    />
                    <input
                      required
                      value={newMeaning}
                      onChange={(e) => setNewMeaning(e.target.value)}
                      placeholder="Clear meaning"
                      className="os-input px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={newExample}
                      onChange={(e) => setNewExample(e.target.value)}
                      placeholder="Example sentence in speech..."
                      className="os-input flex-1 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                </form>

                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {data.vocabulary.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-100">{v.word}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateData((prev) => ({
                                ...prev,
                                vocabulary: prev.vocabulary.map((item) =>
                                  item.id === v.id ? { ...item, mastered: !item.mastered } : item
                                ),
                              }))
                            }
                            className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                              v.mastered
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            {v.mastered ? 'Mastered' : 'Learning'}
                          </button>
                        </div>
                        <p className="text-slate-300">{v.meaning}</p>
                        {v.example && <p className="italic text-slate-500">&ldquo;{v.example}&rdquo;</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            vocabulary: prev.vocabulary.filter((item) => item.id !== v.id),
                          }))
                        }
                        className="text-slate-500 hover:text-rose-400"
                        aria-label="Delete word"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="space-y-4">
                <h3 className="font-display text-base font-semibold">
                  Practice History &amp; Playback ({data.communicationSessions.length})
                </h3>
                <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                  {data.communicationSessions.map((s) => (
                    <div
                      key={s.id}
                      className="space-y-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-slate-100">{s.topic}</p>
                          <p className="font-mono text-[10px] text-slate-400">
                            {s.date.slice(0, 10)} · {formatDuration(s.durationSec)} · Conf {s.confidenceScore}/10 · Fluency {s.fluencyScore}/10
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              communicationSessions: prev.communicationSessions.filter((item) => item.id !== s.id),
                            }))
                          }
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {s.notes && <p className="text-slate-400">{s.notes}</p>}
                      {s.audioMediaId && <MediaViewer mediaId={s.audioMediaId} kind="audio" />}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </motion.div>
        )}

        {/* ======================== B. FACIAL EXPRESSIONS ======================== */}
        {activeTab === 'facial' && (
          <motion.div
            key="facial"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-6"
          >
            <div className="flex items-center gap-2.5 rounded-2xl border border-sky-400/20 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
              <Info className="h-4 w-4 shrink-0 text-sky-400" />
              <span>
                Camera practice is purely for your private self-observation and delivery habits (smiling ease, eye contact, calm speaking). This tool never diagnoses personality or emotions from facial appearance.
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold">Camera Practice Mirror</h2>
                  <select
                    value={exerciseType}
                    onChange={(e) => setExerciseType(e.target.value as FacialExerciseType)}
                    className="os-input px-3 py-1.5 text-xs"
                  >
                    <option value="Natural Smiling">Natural Smiling Practice</option>
                    <option value="Eye Contact Hold">Eye Contact Practice</option>
                    <option value="Speaking Confidence">Confidence While Speaking</option>
                    <option value="Calm Articulation">Calm Facial Expression Control</option>
                  </select>
                </div>

                <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black/60 flex items-center justify-center">
                  {videoCapture.recordedUrl && !videoCapture.isRecording ? (
                    <video src={videoCapture.recordedUrl} controls playsInline className="h-full w-full object-cover" />
                  ) : (
                    <video
                      ref={videoCapture.videoPreviewRef}
                      muted
                      playsInline
                      className={`h-full w-full object-cover ${videoCapture.isPreviewing ? 'block' : 'hidden'}`}
                    />
                  )}
                  {!videoCapture.isPreviewing && !videoCapture.recordedUrl && (
                    <div className="text-center p-6">
                      <Camera className="mx-auto h-8 w-8 text-slate-500" />
                      <p className="mt-2 text-xs text-slate-400">
                        Enable camera preview or start recording to practice {exerciseType.toLowerCase()}.
                      </p>
                    </div>
                  )}
                  {videoCapture.isRecording && (
                    <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-rose-500/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                      <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                      REC {formatDuration(videoCapture.durationSec)}
                    </div>
                  )}
                </div>

                {videoCapture.error && (
                  <p className="text-xs text-amber-400">{videoCapture.error}</p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {!videoCapture.isPreviewing && !videoCapture.isRecording && (
                    <button
                      type="button"
                      onClick={videoCapture.startPreview}
                      className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium hover:bg-white/[0.08]"
                    >
                      Open Camera Preview
                    </button>
                  )}
                  {!videoCapture.isRecording ? (
                    <button
                      type="button"
                      onClick={videoCapture.startRecording}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                    >
                      <Video className="h-3.5 w-3.5" /> Record Practice Video
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={videoCapture.stopRecording}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Square className="h-3.5 w-3.5" /> Stop Recording
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-[11px] text-slate-400">Self-Observation ({facialRating}/10)</label>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={facialRating}
                      onChange={(e) => setFacialRating(Number(e.target.value))}
                      className="mt-2 w-full accent-sky-400"
                    />
                  </div>
                  <input
                    value={facialNotes}
                    onChange={(e) => setFacialNotes(e.target.value)}
                    placeholder="What looked natural? What to adjust?"
                    className="os-input sm:col-span-2 px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingVideo}
                    onClick={handleSaveVideoSession}
                    className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
                  >
                    {savingVideo ? 'Saving Video...' : 'Save Practice Session'}
                  </button>
                </div>
              </Card>

              {/* Guided Drills & Saved History */}
              <Card className="lg:col-span-5 space-y-4">
                <h3 className="font-display text-base font-semibold">Saved Sessions ({data.facialSessions.length})</h3>
                <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {data.facialSessions.map((fs) => (
                    <div key={fs.id} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold">{fs.exerciseType}</p>
                          <p className="font-mono text-[10px] text-slate-400">
                            {fs.date.slice(0, 10)} · {formatDuration(fs.durationSec)} · Self-rating {fs.selfRating}/10
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              facialSessions: prev.facialSessions.filter((item) => item.id !== fs.id),
                            }))
                          }
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {fs.notes && <p className="text-slate-400">{fs.notes}</p>}
                      {fs.videoMediaId && <MediaViewer mediaId={fs.videoMediaId} kind="video" className="max-h-44" />}
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Side-by-side Compare Recordings from Different Dates */}
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold">
                  <ArrowLeftRight className="h-4 w-4 text-sky-400" /> Compare Recordings Across Dates
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  { label: 'Earlier / Baseline Session', selected: leftCompare, setId: setCompareLeftId },
                  { label: 'Recent / Comparison Session', selected: rightCompare, setId: setCompareRightId },
                ].map((slot, idx) => (
                  <div key={idx} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">{slot.label}</span>
                      <select
                        value={slot.selected?.id || ''}
                        onChange={(e) => slot.setId(e.target.value)}
                        className="os-input px-2.5 py-1 text-xs"
                      >
                        {data.facialSessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.date.slice(0, 10)} — {s.exerciseType} ({s.selfRating}/10)
                          </option>
                        ))}
                      </select>
                    </div>
                    {slot.selected ? (
                      <div className="space-y-2 text-xs">
                        {slot.selected.videoMediaId ? (
                          <MediaViewer mediaId={slot.selected.videoMediaId} kind="video" className="max-h-56" />
                        ) : (
                          <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-white/10 text-slate-500">
                            Session logged without video file ({slot.selected.date.slice(0, 10)})
                          </div>
                        )}
                        <p className="text-slate-300">{slot.selected.notes || 'No notes recorded.'}</p>
                      </div>
                    ) : (
                      <p className="py-8 text-center text-xs text-slate-500">No session selected.</p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        )}

        {/* ======================== C. BODY LANGUAGE ======================== */}
        {activeTab === 'body' && (
          <motion.div
            key="body"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <Card className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#E2B76E]">
                    Daily 1–10 Self-Rating
                  </span>
                  <h2 className="font-display text-lg font-semibold">Body Language Check-In ({today})</h2>
                </div>
                <ProgressRing
                  value={
                    ((blForm.sittingPosture +
                      blForm.standingPosture +
                      blForm.walkingConfidence +
                      blForm.handGestures +
                      blForm.eyeContact +
                      blForm.listeningBehaviour +
                      blForm.personalSpace) /
                      7) *
                    10
                  }
                  size={60}
                  strokeWidth={5}
                  color="#E2B76E"
                  label={`${(
                    (blForm.sittingPosture +
                      blForm.standingPosture +
                      blForm.walkingConfidence +
                      blForm.handGestures +
                      blForm.eyeContact +
                      blForm.listeningBehaviour +
                      blForm.personalSpace) /
                    7
                  ).toFixed(1)}`}
                />
              </div>

              <form onSubmit={handleSaveBodyLanguage} className="space-y-3">
                {[
                  { key: 'sittingPosture' as const, label: 'Sitting Posture' },
                  { key: 'standingPosture' as const, label: 'Standing Posture' },
                  { key: 'walkingConfidence' as const, label: 'Walking Confidence' },
                  { key: 'handGestures' as const, label: 'Hand Gestures' },
                  { key: 'eyeContact' as const, label: 'Eye Contact' },
                  { key: 'listeningBehaviour' as const, label: 'Listening Behaviour' },
                  { key: 'personalSpace' as const, label: 'Personal Space Awareness' },
                ].map((metric) => (
                  <div key={metric.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{metric.label}</span>
                      <span className="font-mono font-semibold text-sky-400">{blForm[metric.key]}/10</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={blForm[metric.key]}
                      onChange={(e) => setBlForm((f) => ({ ...f, [metric.key]: Number(e.target.value) }))}
                      className="w-full accent-sky-400"
                    />
                  </div>
                ))}

                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2">
                  <label className="text-[11px] font-medium text-[#E2B76E]">Daily Body Language Challenge</label>
                  <select
                    value={blForm.dailyChallenge}
                    onChange={(e) => setBlForm((f) => ({ ...f, dailyChallenge: e.target.value }))}
                    className="os-input w-full px-3 py-2 text-xs"
                  >
                    {BODY_LANGUAGE_CHALLENGES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={blForm.challengeCompleted}
                      onChange={(e) => setBlForm((f) => ({ ...f, challengeCompleted: e.target.checked }))}
                      className="rounded accent-emerald-400"
                    />
                    Completed today&apos;s challenge
                  </label>
                </div>

                <textarea
                  rows={2}
                  value={blForm.notes}
                  onChange={(e) => setBlForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Observations from meetings, walks, or conversations..."
                  className="os-input w-full px-3 py-2 text-xs"
                />

                <button
                  type="submit"
                  className="w-full rounded-xl bg-sky-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
                >
                  Save Today&apos;s Presence Rating
                </button>
              </form>
            </Card>

            <div className="lg:col-span-6 space-y-6">
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-display text-base font-semibold">
                    <Sparkles className="h-4 w-4 text-sky-400" /> Performance Report
                  </h3>
                  <div className="inline-flex rounded-xl border border-white/10 p-0.5 text-xs">
                    {(['weekly', 'monthly'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setBlReportPeriod(p)}
                        className={`rounded-lg px-3 py-1 capitalize ${
                          blReportPeriod === p ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bodyChartData}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                      <YAxis domain={[0, 10]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ background: '#10141D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '11px' }}
                      />
                      <Bar dataKey="Average" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Posture" fill="#E2B76E" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card>
                <h3 className="mb-3 font-display text-sm font-semibold">Recent Presence Logs</h3>
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {data.bodyLanguageLogs.map((log) => {
                    const avg = (
                      (log.sittingPosture +
                        log.standingPosture +
                        log.walkingConfidence +
                        log.handGestures +
                        log.eyeContact +
                        log.listeningBehaviour +
                        log.personalSpace) /
                      7
                    ).toFixed(1);
                    return (
                      <div key={log.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-sky-300">{log.date}</span>
                          <span className="rounded-md bg-[#E2B76E]/15 px-2 py-0.5 font-mono text-[11px] text-[#E2B76E]">
                            Avg {avg}/10
                          </span>
                        </div>
                        <p className="mt-1 text-slate-300">{log.dailyChallenge}</p>
                        {log.notes && <p className="mt-1 text-slate-400">{log.notes}</p>}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
