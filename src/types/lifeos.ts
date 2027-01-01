export type ModuleId =
  | 'dashboard'
  | 'self-improvement'
  | 'finance'
  | 'ideas'
  | 'tasks'
  | 'travel'
  | 'dreams'
  | 'journal'
  | 'wallpaper'
  | 'reports'
  | 'extras'
  | 'settings';

export type ThemeMode = 'dark' | 'light';
export type AccentTheme = 'sky' | 'champagne' | 'emerald' | 'titanium';

export type SyncState = 'saved' | 'saving' | 'offline' | 'syncing' | 'error';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  reminderTime?: string; // HH:mm
  recurrence: TaskRecurrence;
  category: string;
  subtasks: SubTask[];
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'UPI' | 'Debit Card' | 'Credit Card' | 'Bank Transfer' | 'Cash' | 'Investment';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  title: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryBudget {
  id: string;
  category: string;
  monthlyLimit: number;
}

export interface FinancialGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  currency: string;
}

export interface NetWorthItem {
  id: string;
  name: string;
  kind: 'asset' | 'liability';
  amount: number;
  category: string;
  updatedAt: string;
}

export type IdeaStage = 'RAW IDEA' | 'EXPLORING' | 'PLANNING' | 'WORKING' | 'COMPLETED';
export type NoteCategory =
  | 'Quick Note'
  | 'Content Creation'
  | 'Instagram'
  | 'YouTube'
  | 'Business'
  | 'Future Project';

export interface NoteItem {
  id: string;
  title: string;
  content: string; // HTML/Markdown-friendly rich text
  category: NoteCategory;
  tags: string[];
  stage: IdeaStage;
  favourite: boolean;
  archived: boolean;
  mediaIds: string[];
  convertedTaskId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunicationSession {
  id: string;
  date: string; // ISO
  topic: string;
  durationSec: number;
  confidenceScore: number; // 1-10
  fluencyScore: number; // 1-10
  notes: string;
  audioMediaId?: string;
}

export interface VocabularyWord {
  id: string;
  word: string;
  meaning: string;
  example: string;
  mastered: boolean;
  createdAt: string;
}

export interface SpeakingChallenge {
  id: string;
  title: string;
  prompt: string;
  targetSeconds: number;
  completed: boolean;
  completedAt?: string;
}

export type FacialExerciseType =
  | 'Natural Smiling'
  | 'Eye Contact Hold'
  | 'Speaking Confidence'
  | 'Calm Articulation';

export interface FacialSession {
  id: string;
  date: string; // ISO
  exerciseType: FacialExerciseType;
  durationSec: number;
  selfRating: number; // 1-10
  notes: string;
  videoMediaId?: string;
}

export interface BodyLanguageLog {
  id: string;
  date: string; // YYYY-MM-DD
  sittingPosture: number;
  standingPosture: number;
  walkingConfidence: number;
  handGestures: number;
  eyeContact: number;
  listeningBehaviour: number;
  personalSpace: number;
  dailyChallenge: string;
  challengeCompleted: boolean;
  notes: string;
}

export type TravelCategory = 'VISITED' | 'WANT_TO_VISIT' | 'DREAM';

export interface TravelPlace {
  id: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  category: TravelCategory;
  visitDate?: string; // YYYY-MM-DD
  description: string;
  memories: string;
  collectionName: string;
  favourite: boolean;
  mediaIds: string[];
  presetImage?: string;
  distanceKm: number;
  createdAt: string;
  updatedAt: string;
}

export interface DreamMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface DreamItem {
  id: string;
  title: string;
  description: string;
  category: string;
  presetImage?: string;
  imageMediaId?: string;
  isBmwM4Card?: boolean;
  targetAmount?: number;
  currentSaved?: number;
  currency: string;
  targetDate: string;
  progress: number; // 0-100
  milestones: DreamMilestone[];
  actionSteps: DreamMilestone[];
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  highlights: string;
  learned: string;
  achieved: string;
  improve: string;
  bestMoment: string;
  thoughts: string;
  mediaIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WallpaperTextLayer {
  id: string;
  type: 'text';
  text: string;
  x: number; // 0-100%
  y: number; // 0-100%
  fontSize: number;
  fontFamily: 'Plus Jakarta Sans' | 'Playfair Display' | 'JetBrains Mono' | 'Inter';
  fontWeight: number;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing: number;
  shadow: boolean;
  visible: boolean;
  opacity: number;
}

export interface WallpaperDesign {
  id: string;
  name: string;
  backgroundMode: 'preset' | 'gradient' | 'upload';
  presetId: 'bmw-m4' | 'dream-horizon' | 'bmw-dream';
  gradientId: string;
  uploadedMediaId?: string;
  imageZoom: number;
  imageOffsetX: number;
  imageOffsetY: number;
  blur: number;
  vignette: number;
  ambientGlow: number;
  layers: WallpaperTextLayer[];
  updatedAt: string;
}

export interface HabitItem {
  id: string;
  name: string;
  category: string;
  targetDaysPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD
  createdAt: string;
}

export interface LearningItem {
  id: string;
  title: string;
  platform: string;
  category: string;
  progress: number; // 0-100
  hoursLogged: number;
  status: 'Active' | 'Completed' | 'Queued';
  notes: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  totalPages: number;
  currentPage: number;
  status: 'Reading' | 'Completed' | 'Want to Read';
  rating?: number;
  keyTakeaways: string;
}

export interface ImportantLink {
  id: string;
  title: string;
  url: string;
  category: string;
  description: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface UserProfile {
  name: string;
  tagline: string;
  homeCity: string;
  homeLat: number;
  homeLng: number;
  theme: ThemeMode;
  accent: AccentTheme;
  currency: string;
  widgetOrder: string[];
  dailyQuoteIndex: number;
  notificationsEnabled: boolean;
}

export interface LifeOSData {
  schemaVersion: number;
  isDemoData: boolean;
  lastModified: string;
  profile: UserProfile;
  tasks: TaskItem[];
  transactions: Transaction[];
  budgets: CategoryBudget[];
  financialGoals: FinancialGoal[];
  netWorthItems: NetWorthItem[];
  notes: NoteItem[];
  communicationSessions: CommunicationSession[];
  vocabulary: VocabularyWord[];
  speakingChallenges: SpeakingChallenge[];
  facialSessions: FacialSession[];
  bodyLanguageLogs: BodyLanguageLog[];
  travelPlaces: TravelPlace[];
  dreams: DreamItem[];
  journalEntries: JournalEntry[];
  wallpaperDesigns: WallpaperDesign[];
  habits: HabitItem[];
  learningItems: LearningItem[];
  books: BookItem[];
  importantLinks: ImportantLink[];
  achievements: AchievementItem[];
}
