import * as SQLite from 'expo-sqlite'

let _db: SQLite.SQLiteDatabase | null = null

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db
  _db = await SQLite.openDatabaseAsync('cultiva.db')
  return _db
}

export async function initDatabase(): Promise<void> {
  const db = await getDb()

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS sync_meta (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fields (
      id          TEXT PRIMARY KEY,
      farm_id     TEXT NOT NULL,
      name        TEXT NOT NULL,
      area        REAL NOT NULL,
      crop_type   TEXT NOT NULL,
      soil_type   TEXT,
      irrigated   INTEGER NOT NULL DEFAULT 0,
      synced_at   TEXT,
      raw_json    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activities (
      id           TEXT PRIMARY KEY,
      local_id     TEXT UNIQUE,
      farm_id      TEXT NOT NULL,
      field_id     TEXT,
      type         TEXT NOT NULL,
      description  TEXT NOT NULL,
      date         TEXT NOT NULL,
      area         REAL,
      sync_status  TEXT NOT NULL DEFAULT 'PENDING',
      created_at   TEXT NOT NULL,
      raw_json     TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_activities_sync ON activities (sync_status);
    CREATE INDEX IF NOT EXISTS idx_activities_date ON activities (date DESC);

    CREATE TABLE IF NOT EXISTS harvests (
      id          TEXT PRIMARY KEY,
      local_id    TEXT UNIQUE,
      farm_id     TEXT NOT NULL,
      field_id    TEXT NOT NULL,
      date        TEXT NOT NULL,
      quantity    REAL NOT NULL,
      area        REAL NOT NULL,
      yield_per_ha REAL NOT NULL,
      humidity    REAL,
      sale_price  REAL,
      notes       TEXT,
      sync_status TEXT NOT NULL DEFAULT 'PENDING',
      created_at  TEXT NOT NULL,
      raw_json    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id         TEXT PRIMARY KEY,
      farm_id    TEXT NOT NULL,
      severity   TEXT NOT NULL,
      title      TEXT NOT NULL,
      message    TEXT NOT NULL,
      type       TEXT NOT NULL,
      read       INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inputs (
      id             TEXT PRIMARY KEY,
      farm_id        TEXT NOT NULL,
      name           TEXT NOT NULL,
      category       TEXT NOT NULL,
      quantity       REAL NOT NULL,
      unit           TEXT NOT NULL,
      cost_per_unit  REAL,
      supplier       TEXT,
      synced_at      TEXT,
      raw_json       TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_inputs_farm ON inputs (farm_id);
  `)

  // Migration: photo_uri on activities (ignore if already exists)
  try {
    await db.execAsync('ALTER TABLE activities ADD COLUMN photo_uri TEXT')
  } catch {
    // Column already exists
  }
}

// ── Sync meta ──────────────────────────────────────────────────

export async function getSyncMeta(key: string): Promise<string | null> {
  const db = await getDb()
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM sync_meta WHERE key = ?',
    [key],
  )
  return row?.value ?? null
}

export async function setSyncMeta(key: string, value: string): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    'INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)',
    [key, value],
  )
}

// ── Activities ─────────────────────────────────────────────────

export interface LocalActivity {
  id: string
  localId: string
  farmId: string
  fieldId?: string
  type: string
  description: string
  date: string
  area?: number
  photoUri?: string
  syncStatus: 'PENDING' | 'SYNCED' | 'CONFLICT' | 'ERROR'
  createdAt: string
  rawJson: string
}

export async function upsertActivity(a: LocalActivity): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT OR REPLACE INTO activities
      (id, local_id, farm_id, field_id, type, description, date, area, photo_uri, sync_status, created_at, raw_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      a.id, a.localId, a.farmId, a.fieldId ?? null,
      a.type, a.description, a.date, a.area ?? null,
      a.photoUri ?? null, a.syncStatus, a.createdAt, a.rawJson,
    ],
  )
}

export async function getActivities(farmId: string, limit = 50): Promise<LocalActivity[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM activities WHERE farm_id = ? ORDER BY date DESC LIMIT ?`,
    [farmId, limit],
  )
  return rows.map(mapActivity)
}

export async function getPendingActivities(): Promise<LocalActivity[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM activities WHERE sync_status = 'PENDING' ORDER BY created_at ASC`,
  )
  return rows.map(mapActivity)
}

export async function markActivitySynced(localId: string): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `UPDATE activities SET sync_status = 'SYNCED' WHERE local_id = ?`,
    [localId],
  )
}

function mapActivity(r: any): LocalActivity {
  return {
    id: r.id,
    localId: r.local_id,
    farmId: r.farm_id,
    fieldId: r.field_id,
    type: r.type,
    description: r.description,
    date: r.date,
    area: r.area,
    photoUri: r.photo_uri ?? undefined,
    syncStatus: r.sync_status,
    createdAt: r.created_at,
    rawJson: r.raw_json,
  }
}

// ── Fields ─────────────────────────────────────────────────────

export interface LocalField {
  id: string
  farmId: string
  name: string
  area: number
  cropType: string
  soilType?: string
  irrigated: boolean
  rawJson: string
}

export async function upsertField(f: LocalField): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT OR REPLACE INTO fields
      (id, farm_id, name, area, crop_type, soil_type, irrigated, raw_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [f.id, f.farmId, f.name, f.area, f.cropType, f.soilType ?? null, f.irrigated ? 1 : 0, f.rawJson],
  )
}

export async function getFields(farmId: string): Promise<LocalField[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM fields WHERE farm_id = ? ORDER BY name ASC`,
    [farmId],
  )
  return rows.map((r) => ({
    id: r.id,
    farmId: r.farm_id,
    name: r.name,
    area: r.area,
    cropType: r.crop_type,
    soilType: r.soil_type,
    irrigated: r.irrigated === 1,
    rawJson: r.raw_json,
  }))
}

// ── Alerts ─────────────────────────────────────────────────────

export interface LocalAlert {
  id: string
  farmId: string
  severity: string
  title: string
  message: string
  type: string
  read: boolean
  createdAt: string
}

export async function upsertAlert(a: LocalAlert): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT OR REPLACE INTO alerts
      (id, farm_id, severity, title, message, type, read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [a.id, a.farmId, a.severity, a.title, a.message, a.type, a.read ? 1 : 0, a.createdAt],
  )
}

export async function getAlerts(farmId: string): Promise<LocalAlert[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM alerts WHERE farm_id = ? ORDER BY created_at DESC LIMIT 50`,
    [farmId],
  )
  return rows.map((r) => ({
    id: r.id,
    farmId: r.farm_id,
    severity: r.severity,
    title: r.title,
    message: r.message,
    type: r.type,
    read: r.read === 1,
    createdAt: r.created_at,
  }))
}

export async function markAlertRead(id: string): Promise<void> {
  const db = await getDb()
  await db.runAsync(`UPDATE alerts SET read = 1 WHERE id = ?`, [id])
}

export async function getUnreadAlertCount(farmId: string): Promise<number> {
  const db = await getDb()
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM alerts WHERE farm_id = ? AND read = 0`,
    [farmId],
  )
  return row?.count ?? 0
}

// ── Harvests ────────────────────────────────────────────────────

export interface LocalHarvest {
  id: string
  localId: string
  farmId: string
  fieldId: string
  date: string
  quantity: number
  area: number
  yieldPerHa: number
  humidity?: number
  salePrice?: number
  notes?: string
  syncStatus: 'PENDING' | 'SYNCED' | 'CONFLICT' | 'ERROR'
  createdAt: string
  rawJson: string
}

export async function upsertHarvest(h: LocalHarvest): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT OR REPLACE INTO harvests
      (id, local_id, farm_id, field_id, date, quantity, area, yield_per_ha, humidity, sale_price, notes, sync_status, created_at, raw_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      h.id, h.localId, h.farmId, h.fieldId,
      h.date, h.quantity, h.area, h.yieldPerHa,
      h.humidity ?? null, h.salePrice ?? null, h.notes ?? null,
      h.syncStatus, h.createdAt, h.rawJson,
    ],
  )
}

export async function getHarvests(farmId: string, limit = 50): Promise<LocalHarvest[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM harvests WHERE farm_id = ? ORDER BY date DESC LIMIT ?`,
    [farmId, limit],
  )
  return rows.map((r: any) => ({
    id: r.id,
    localId: r.local_id,
    farmId: r.farm_id,
    fieldId: r.field_id,
    date: r.date,
    quantity: r.quantity,
    area: r.area,
    yieldPerHa: r.yield_per_ha,
    humidity: r.humidity,
    salePrice: r.sale_price,
    notes: r.notes,
    syncStatus: r.sync_status,
    createdAt: r.created_at,
    rawJson: r.raw_json,
  }))
}

export async function getPendingHarvests(): Promise<LocalHarvest[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM harvests WHERE sync_status = 'PENDING' ORDER BY created_at ASC`,
  )
  return rows.map((r: any) => ({
    id: r.id,
    localId: r.local_id,
    farmId: r.farm_id,
    fieldId: r.field_id,
    date: r.date,
    quantity: r.quantity,
    area: r.area,
    yieldPerHa: r.yield_per_ha,
    humidity: r.humidity,
    salePrice: r.sale_price,
    notes: r.notes,
    syncStatus: r.sync_status,
    createdAt: r.created_at,
    rawJson: r.raw_json,
  }))
}

export async function markHarvestSynced(localId: string): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `UPDATE harvests SET sync_status = 'SYNCED' WHERE local_id = ?`,
    [localId],
  )
}

// ── Inputs ──────────────────────────────────────────────────────

export interface LocalInput {
  id: string
  farmId: string
  name: string
  category: string
  quantity: number
  unit: string
  costPerUnit?: number
  supplier?: string
  rawJson: string
}

export async function upsertInput(i: LocalInput): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT OR REPLACE INTO inputs
      (id, farm_id, name, category, quantity, unit, cost_per_unit, supplier, synced_at, raw_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [i.id, i.farmId, i.name, i.category, i.quantity, i.unit, i.costPerUnit ?? null, i.supplier ?? null, new Date().toISOString(), i.rawJson],
  )
}

export async function getInputs(farmId: string): Promise<LocalInput[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM inputs WHERE farm_id = ? ORDER BY category ASC, name ASC`,
    [farmId],
  )
  return rows.map((r: any) => ({
    id: r.id,
    farmId: r.farm_id,
    name: r.name,
    category: r.category,
    quantity: r.quantity,
    unit: r.unit,
    costPerUnit: r.cost_per_unit,
    supplier: r.supplier,
    rawJson: r.raw_json,
  }))
}
