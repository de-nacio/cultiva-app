// ─── Enums ────────────────────────────────────────────────────
export enum UserRole {
  OWNER    = 'OWNER',
  MANAGER  = 'MANAGER',
  TECHNICIAN = 'TECHNICIAN',
  OPERATOR = 'OPERATOR',
}

export enum ActivityType {
  PLANTING       = 'PLANTING',
  FERTILIZING    = 'FERTILIZING',
  SPRAYING       = 'SPRAYING',
  IRRIGATION     = 'IRRIGATION',
  HARVEST        = 'HARVEST',
  SOIL_ANALYSIS  = 'SOIL_ANALYSIS',
  OBSERVATION    = 'OBSERVATION',
  MAINTENANCE    = 'MAINTENANCE',
  OTHER          = 'OTHER',
}

export enum CropType {
  SOY        = 'SOY',
  CORN       = 'CORN',
  COTTON     = 'COTTON',
  SUGARCANE  = 'SUGARCANE',
  COFFEE     = 'COFFEE',
  WHEAT      = 'WHEAT',
  RICE       = 'RICE',
  BEANS      = 'BEANS',
  CATTLE     = 'CATTLE',
  OTHER      = 'OTHER',
}

export enum SyncStatus {
  PENDING   = 'PENDING',
  SYNCED    = 'SYNCED',
  CONFLICT  = 'CONFLICT',
  ERROR     = 'ERROR',
}

export enum AlertSeverity {
  INFO    = 'INFO',
  WARNING = 'WARNING',
  DANGER  = 'DANGER',
}

// ─── Auth ─────────────────────────────────────────────────────
export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface JwtPayload {
  sub: string
  email: string
  role: UserRole
  farmId?: string
}

// ─── User ─────────────────────────────────────────────────────
export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  phone?: string
  avatar?: string
  farmId?: string
  createdAt: string
}

// ─── Farm ─────────────────────────────────────────────────────
export interface Farm {
  id: string
  name: string
  document: string       // CNPJ ou CPF
  car?: string           // Cadastro Ambiental Rural
  totalArea: number      // hectares
  city: string
  state: string
  latitude?: number
  longitude?: number
  cropTypes: CropType[]
  ownerId: string
  createdAt: string
}

// ─── Field (Talhão) ───────────────────────────────────────────
export interface Field {
  id: string
  farmId: string
  name: string
  area: number           // hectares
  cropType: CropType
  geometry?: GeoPolygon  // GeoJSON
  soilType?: string
  irrigated: boolean
  currentCycle?: ProductionCycle
  createdAt: string
}

export interface GeoPolygon {
  type: 'Polygon'
  coordinates: number[][][]
}

// ─── Production Cycle ─────────────────────────────────────────
export interface ProductionCycle {
  id: string
  fieldId: string
  cropType: CropType
  variety?: string
  plantingDate?: string
  expectedHarvestDate?: string
  actualHarvestDate?: string
  expectedYield?: number    // kg/ha
  actualYield?: number      // kg/ha
  status: 'ACTIVE' | 'HARVESTED' | 'FAILED'
}

// ─── Activity ─────────────────────────────────────────────────
export interface Activity {
  id: string
  farmId: string
  fieldId?: string
  cycleId?: string
  type: ActivityType
  description: string
  date: string
  operatorId: string
  operator?: User
  area?: number
  photos?: string[]
  inputs?: ActivityInput[]
  weather?: WeatherSnapshot
  aiAnalysis?: AiAnalysis
  syncStatus: SyncStatus
  localId?: string       // ID offline para sync
  createdAt: string
}

export interface ActivityInput {
  inputId: string
  name: string
  quantity: number
  unit: string
  costPerUnit?: number
}

export interface WeatherSnapshot {
  temperature: number
  humidity: number
  windSpeed: number
  precipitation: number
  condition: string
}

// ─── Input (Insumo) ───────────────────────────────────────────
export interface Input {
  id: string
  farmId: string
  name: string
  category: 'PESTICIDE' | 'FERTILIZER' | 'SEED' | 'FUEL' | 'OTHER'
  unit: string
  currentStock: number
  minStock: number
  costPerUnit: number
  supplier?: string
  registrationNumber?: string  // registro MAPA
}

// ─── Harvest ──────────────────────────────────────────────────
export interface Harvest {
  id: string
  farmId: string
  fieldId: string
  cycleId: string
  date: string
  quantity: number     // kg
  area: number         // ha colhida
  yieldPerHa: number   // kg/ha
  humidity?: number    // % umidade
  impurity?: number    // % impureza
  salePrice?: number   // R$/saca ou R$/kg
  notes?: string
}

// ─── Financial ────────────────────────────────────────────────
export interface FinancialEntry {
  id: string
  farmId: string
  type: 'INCOME' | 'EXPENSE'
  category: string
  description: string
  amount: number
  date: string
  cycleId?: string
  fieldId?: string
}

export interface FinancialSummary {
  totalIncome: number
  totalExpense: number
  balance: number
  costPerHa: number
  revenuePerHa: number
  roi: number
}

// ─── AI ───────────────────────────────────────────────────────
export interface AiAnalysis {
  summary: string
  insights: string[]
  recommendations: string[]
  risks?: string[]
  confidence: number
  generatedAt: string
}

export interface AiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  context?: string
  createdAt: string
}

export interface AiChatSession {
  id: string
  farmId: string
  messages: AiMessage[]
  title?: string
  createdAt: string
}

// ─── Dashboard ────────────────────────────────────────────────
export interface DashboardSummary {
  farm: Farm
  fields: {
    total: number
    active: number
    totalArea: number
  }
  activities: {
    thisWeek: number
    thisMonth: number
    recentList: Activity[]
  }
  harvests: {
    thisYear: number
    totalKg: number
    avgYieldPerHa: number
  }
  financial: FinancialSummary
  alerts: Alert[]
  aiInsight: AiAnalysis
  weather: WeatherForecast
}

export interface Alert {
  id: string
  farmId: string
  severity: AlertSeverity
  title: string
  message: string
  type: 'WEATHER' | 'STOCK' | 'DEADLINE' | 'AI' | 'FINANCIAL'
  read: boolean
  createdAt: string
}

// ─── Weather ──────────────────────────────────────────────────
export interface WeatherForecast {
  current: WeatherSnapshot
  daily: DailyForecast[]
  alerts?: string[]
}

export interface DailyForecast {
  date: string
  tempMin: number
  tempMax: number
  precipitation: number
  humidity: number
  condition: string
  suitableForSpraying: boolean
  suitableForHarvest: boolean
}

// ─── Sync (Mobile) ────────────────────────────────────────────
export interface SyncPayload {
  deviceId: string
  lastSyncAt?: string
  activities: Partial<Activity>[]
  harvests?: Partial<Harvest>[]
}

export interface SyncResult {
  synced: number
  conflicts: number
  errors: number
  serverTimestamp: string
}

// ─── Pagination ───────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
  errors?: string[]
}
