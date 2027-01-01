export type ModuleId =
  | 'dashboard'
  | 'personal-dev'
  | 'productivity'
  | 'learning'
  | 'finance'
  | 'travel'
  | 'ideas'
  | 'memories'
  | 'dream-garage'
  | 'life-graph'
  | 'calendar'
  | 'wallpaper'
  | 'reports'
  | 'settings';

export type ThemeMode = 'dark' | 'light';
export type AccentTheme = 'purple' | 'blue' | 'emerald' | 'coral' | 'gold' | 'lime' | 'pink' | 'sky';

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
  projectId?: string;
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
  linkedDreamId?: string;
}

export interface NetWorthItem {
  id: string;
  name: string;
  kind: 'asset' | 'liability';
  amount: number;
  category: string;
  updatedAt: string;
}

// 18. Subscription Manager
export interface SubscriptionItem {
  id: string;
  name: string;
  amount: number;
  cycle: 'Monthly' | 'Yearly' | 'Quarterly';
  nextRenewalDate: string;
  category: string;
  active: boolean;
}

// 19. Bills & Payment Calendar
export interface BillItem {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  category: string;
  paid: boolean;
  paidAt?: string;
}

// 20. Debt Repayment Planner
export interface DebtItem {
  id: string;
  lender: string;
  totalAmount: number;
  paidAmount: number;
  monthlyPayment: number;
  interestRate: number;
  targetDate: string;
}

// 21. Purchase Wishlist
export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  priority: 'Low' | 'Medium' | 'High';
  plannedDate: string;
  purchased: boolean;
  imageMediaId?: string;
  link?: string;
}

// 22. Asset Register
export interface AssetRegisterItem {
  id: string;
  name: string;
  category: 'Vehicles' | 'Electronics' | 'Property' | 'Equipment' | 'Valuables';
  currentValue: number;
  purchaseDate: string;
  notes: string;
  history: Array<{ date: string; value: number }>;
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
  content: string;
  category: NoteCategory;
  tags: string[];
  stage: IdeaStage;
  favourite: boolean;
  archived: boolean;
  mediaIds: string[];
  convertedTaskId?: string;
  linkedDreamId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunicationSession {
  id: string;
  date: string;
  topic: string;
  durationSec: number;
  confidenceScore: number;
  fluencyScore: number;
  notes: string;
  audioMediaId?: string;
}

export interface VocabularyWord {
  id: string;
  word: string;
  meaning: string;
  example: string;
  pronunciation?: string;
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
  date: string;
  exerciseType: FacialExerciseType;
  durationSec: number;
  selfRating: number;
  notes: string;
  videoMediaId?: string;
}

export interface BodyLanguageLog {
  id: string;
  date: string;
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

// 01. Life Timeline
export interface LifeTimelineEvent {
  id: string;
  title: string;
  date: string;
  category: 'Milestone' | 'Achievement' | 'Experience' | 'Turning Point' | 'Travel';
  description: string;
  important: boolean;
  mediaId?: string;
}

// 02. Gratitude Journal
export interface GratitudeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  items: [string, string, string];
  reflection?: string;
}

// 03. Mood & Energy Tracker
export interface MoodEnergyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood: 'Energized' | 'Focused' | 'Calm' | 'Grateful' | 'Tired' | 'Stressed';
  moodScore: number; // 1-10
  energyLevel: number; // 1-10
  notes: string;
}

// 04. Decision Journal
export interface DecisionEntry {
  id: string;
  date: string;
  title: string;
  situation: string;
  options: string;
  reasoning: string;
  expectedResult: string;
  actualOutcome: string;
  lessonsLearned: string;
}

// 05. Weekly Self-Review
export interface WeeklyReviewEntry {
  id: string;
  weekOf: string; // YYYY-MM-DD
  achieved: string;
  learned: string;
  mistakes: string;
  improve: string;
  nextPriorities: string;
}

// 06. My Life Principles
export interface LifePrinciple {
  id: string;
  title: string;
  category: 'Mindset' | 'Rule' | 'Value' | 'Boundary';
  description: string;
}

// 07. Time Blocking Calendar
export interface TimeBlock {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  title: string;
  category: 'Deep Work' | 'Learning' | 'Health' | 'Finance' | 'Personal';
  color: string;
  completed: boolean;
}

// 08. Time Tracker
export type TimeTrackCategory =
  | 'Work'
  | 'Learning'
  | 'Personal Development'
  | 'Entertainment'
  | 'Exercise'
  | 'Projects';

export interface TimeLogEntry {
  id: string;
  date: string;
  category: TimeTrackCategory;
  label: string;
  minutes: number;
}

// 09. Project Manager
export interface ProjectBoard {
  id: string;
  title: string;
  description: string;
  status: 'Planning' | 'Active' | 'On Hold' | 'Completed';
  deadline: string;
  milestones: DreamMilestone[];
  linkedDreamId?: string;
}

// 10. People & Connections
export interface PersonContact {
  id: string;
  name: string;
  relation: string;
  importantDate?: string;
  lastInteraction: string;
  followUpDate?: string;
  notes: string;
}

// 11. Meeting & Conversation Log
export interface ConversationLog {
  id: string;
  date: string;
  withPerson: string;
  topic: string;
  summary: string;
  commitments: string;
  followUpDone: boolean;
}

// 12. Universal Inbox
export interface InboxCaptureItem {
  id: string;
  kind: 'Thought' | 'Link' | 'Text' | 'Reminder' | 'Image' | 'Idea';
  content: string;
  url?: string;
  mediaId?: string;
  processed: boolean;
  createdAt: string;
}

// 13. Smart Flashcards
export interface FlashcardItem {
  id: string;
  deck: string;
  question: string;
  answer: string;
  confidence: number; // 1-5
}

// 15. Skill Tree
export interface SkillNodeItem {
  id: string;
  name: string;
  domain: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Completed';
  progress: number;
  milestones: DreamMilestone[];
  linkedDreamId?: string;
}

// 17. Voice Memo Library
export interface VoiceMemoItem {
  id: string;
  title: string;
  category: string;
  durationSec: number;
  mediaId: string;
  createdAt: string;
}

// 23. Trip Planner
export interface TripPlan {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  budgetInr: number;
  spentInr: number;
  activities: Array<{ id: string; day: string; title: string; done: boolean }>;
}

// 24. Packing Checklist
export interface PackingList {
  id: string;
  name: string;
  tripType: string;
  items: Array<{ id: string; label: string; packed: boolean }>;
}

// 26. Mind Map Creator
export interface MindMapDocument {
  id: string;
  title: string;
  nodes: Array<{
    id: string;
    label: string;
    notes: string;
    color: string;
    x: number;
    y: number;
  }>;
  edges: Array<{ id: string; source: string; target: string }>;
  updatedAt: string;
}

// 28. Quote Collection
export interface QuoteItem {
  id: string;
  text: string;
  author: string;
  category: string;
  favourite: boolean;
}

// 29. Personal Memory Vault
export interface VaultMemoryItem {
  id: string;
  title: string;
  category: 'Photograph' | 'Certificate' | 'Ticket' | 'Document' | 'Achievement' | 'Special Memory';
  date: string;
  description: string;
  mediaId?: string;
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
  visitDate?: string;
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
  progress: number;
  milestones: DreamMilestone[];
  actionSteps: DreamMilestone[];
  notes?: string;
  achievementHistory?: Array<{ date: string; note: string }>;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  time: string;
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
  x: number;
  y: number;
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

export type ClockCategory = 'digital' | 'analogue' | 'minimal' | 'neon' | 'automotive';

export type ClockTemplateId =
  | 'digital-classic'
  | 'digital-stacked'
  | 'digital-glass-pill'
  | 'analogue-minimal'
  | 'analogue-chronograph'
  | 'minimal-editorial'
  | 'minimal-vertical'
  | 'neon-cyber'
  | 'neon-hud-ring'
  | 'auto-m4-tachometer'
  | 'auto-lime-carbon';

export type WallpaperResolution = '1440x3200' | '2160x3840';

export interface WallpaperClockConfig {
  enabled: boolean;
  category: ClockCategory;
  templateId: ClockTemplateId;
  timeFormat: '12h' | '24h';
  showSeconds: boolean;
  showDate: boolean;
  showWeekday: boolean;
  showMonth: boolean;
  dateFormatStyle: 'full' | 'compact' | 'numeric';
  timezone: string; // 'local' or IANA timezone e.g. 'Asia/Kolkata'
  // Separate time & date positioning (0-100%)
  timeX: number;
  timeY: number;
  dateX: number;
  dateY: number;
  // Styling
  fontFamily: 'Plus Jakarta Sans' | 'Playfair Display' | 'JetBrains Mono' | 'Inter';
  timeFontSize: number; // preview scale px (18 - 96)
  dateFontSize: number; // preview scale px (10 - 32)
  clockScale: number; // 0.6 - 1.5 for analogue/automotive dials
  color: string;
  secondaryColor: string;
  useGradient: boolean;
  gradientFrom: string;
  gradientTo: string;
  opacity: number;
  shadow: boolean;
  shadowIntensity: number; // 0 - 1
}

export interface WallpaperDesign {
  id: string;
  name: string;
  backgroundMode: 'preset' | 'gradient' | 'upload';
  presetId: 'bmw-m4' | 'dream-horizon' | 'bmw-dream' | 'bmw-lime';
  gradientId: string;
  uploadedMediaId?: string;
  imageZoom: number;
  imageOffsetX: number;
  imageOffsetY: number;
  blur: number;
  vignette: number;
  ambientGlow: number;
  exportResolution?: WallpaperResolution;
  clock?: WallpaperClockConfig;
  layers: WallpaperTextLayer[];
  updatedAt: string;
}

export interface HabitItem {
  id: string;
  name: string;
  category: string;
  targetDaysPerWeek: number;
  completedDates: string[];
  createdAt: string;
}

export interface LearningItem {
  id: string;
  title: string;
  platform: string;
  category: string;
  progress: number;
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
  favoriteQuote?: string;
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
  hiddenWidgets: string[];
  wideWidgets: string[];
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
  subscriptions: SubscriptionItem[];
  bills: BillItem[];
  debts: DebtItem[];
  wishlist: WishlistItem[];
  assetsRegister: AssetRegisterItem[];
  notes: NoteItem[];
  communicationSessions: CommunicationSession[];
  vocabulary: VocabularyWord[];
  speakingChallenges: SpeakingChallenge[];
  facialSessions: FacialSession[];
  bodyLanguageLogs: BodyLanguageLog[];
  lifeTimeline: LifeTimelineEvent[];
  gratitudeEntries: GratitudeEntry[];
  moodEnergyLogs: MoodEnergyEntry[];
  decisionJournal: DecisionEntry[];
  weeklyReviews: WeeklyReviewEntry[];
  lifePrinciples: LifePrinciple[];
  timeBlocks: TimeBlock[];
  timeLogs: TimeLogEntry[];
  projects: ProjectBoard[];
  contacts: PersonContact[];
  conversations: ConversationLog[];
  inboxItems: InboxCaptureItem[];
  flashcards: FlashcardItem[];
  skillTree: SkillNodeItem[];
  voiceMemos: VoiceMemoItem[];
  tripPlans: TripPlan[];
  packingLists: PackingList[];
  mindMaps: MindMapDocument[];
  quotes: QuoteItem[];
  memoryVault: VaultMemoryItem[];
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
