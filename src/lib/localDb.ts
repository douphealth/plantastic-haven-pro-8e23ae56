// On-device data store for the Pro workspace (garden, journal, lesson progress).
// It keeps the small query-builder shape the pages already use
// (from().select().eq().order()...), backed by localStorage. Nothing leaves the device.
import catalogRows from "@/data/plantCatalog.json";
import { readLicense } from "@/lib/proAccess";

type Row = Record<string, any>;
type Result<T = any> = { data: T; error: { message: string } | null; count?: number | null };
type Filter = { column: string; op: "eq" | "in"; value: unknown };

export const LOCAL_USER_ID_KEY = "ph_local_user_id";
const TABLE_PREFIX = "ph_db_";
const PERSISTED_TABLES = ["user_plants", "plant_journal_entries", "lesson_progress", "profile"] as const;
const CATALOG = catalogRows as Row[];

let temporaryUserId: string | undefined;
export function localUserId(): string {
  try {
    let id = localStorage.getItem(LOCAL_USER_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(LOCAL_USER_ID_KEY, id);
    }
    return id;
  } catch {
    return temporaryUserId ||= crypto.randomUUID();
  }
}

function readTable(table: string): Row[] {
  if (table === "plants") return CATALOG.map((row) => ({ ...row }));
  if (table === "profiles") {
    const stored = readTable("profile")[0] || {};
    const license = readLicense();
    return [
      {
        display_name: null,
        avatar_url: null,
        ...stored,
        user_id: localUserId(),
        email: license?.email || null,
        subscription_tier: license ? "pro" : "free",
      },
    ];
  }
  try {
    const raw = localStorage.getItem(TABLE_PREFIX + table);
    const rows = raw ? JSON.parse(raw) : [];
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function writeTable(table: string, rows: Row[]) {
  if (table === "plants") throw new Error("The plant catalog is read-only");
  if (table === "profiles") {
    const { subscription_tier: _tier, email: _email, ...rest } = rows[0] || {};
    writeTable("profile", [rest]);
    return;
  }
  try {
    localStorage.setItem(TABLE_PREFIX + table, JSON.stringify(rows));
  } catch {
    throw new Error("This browser's storage is full. Remove some photos or export and clear old entries.");
  }
}

const matches = (row: Row, filters: Filter[]) =>
  filters.every((f) =>
    f.op === "eq"
      ? String(row[f.column]) === String(f.value)
      : Array.isArray(f.value) && f.value.map(String).includes(String(row[f.column]))
  );

// "*, plants(*)" attaches the catalog plant through plant_id.
function withRelations(rows: Row[], columns: string): Row[] {
  if (!/\bplants\s*\(/.test(columns)) return rows;
  return rows.map((row) => ({
    ...row,
    plants: row.plant_id ? CATALOG.find((plant) => plant.id === row.plant_id) || null : null,
  }));
}

class Query<T = any> implements PromiseLike<Result<T>> {
  private filters: Filter[] = [];
  private orderBy: { column: string; ascending: boolean }[] = [];
  private max: number | null = null;
  private mode: "many" | "single" | "maybeSingle" = "many";
  private action: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private payload: Row | Row[] | null = null;
  private columns = "*";
  private returning = false;
  private onConflict: string[] = [];

  constructor(private table: string) {}

  select(columns = "*") {
    if (this.action === "select") this.columns = columns;
    else this.returning = true;
    return this;
  }
  insert(values: Row | Row[]) {
    this.action = "insert";
    this.payload = values;
    return this;
  }
  upsert(values: Row | Row[], options?: { onConflict?: string }) {
    this.action = "upsert";
    this.payload = values;
    this.onConflict = (options?.onConflict || "id").split(",").map((c) => c.trim());
    return this;
  }
  update(values: Row) {
    this.action = "update";
    this.payload = values;
    return this;
  }
  delete() {
    this.action = "delete";
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push({ column, op: "eq", value });
    return this;
  }
  in(column: string, values: unknown[]) {
    this.filters.push({ column, op: "in", value: values });
    return this;
  }
  match(values: Row) {
    for (const [column, value] of Object.entries(values)) this.eq(column, value);
    return this;
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.orderBy.push({ column, ascending: options?.ascending !== false });
    return this;
  }
  limit(count: number) {
    this.max = count;
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }

  private shape(rows: Row[]): Result<T> {
    if (this.mode === "many") return { data: rows as T, error: null };
    if (rows.length > 1 && this.mode === "single") {
      return { data: null as T, error: { message: "More than one row matched" } };
    }
    if (rows.length === 0 && this.mode === "single") {
      return { data: null as T, error: { message: "No row found" } };
    }
    return { data: (rows[0] ?? null) as T, error: null };
  }

  private execute(): Result<T> {
    const now = new Date().toISOString();
    const rows = readTable(this.table);

    if (this.action === "select") {
      let selected = rows.filter((row) => matches(row, this.filters));
      for (const { column, ascending } of [...this.orderBy].reverse()) {
        selected = [...selected].sort((a, b) => {
          const left = a[column];
          const right = b[column];
          if (left === right) return 0;
          if (left === null || left === undefined) return 1;
          if (right === null || right === undefined) return -1;
          return (left < right ? -1 : 1) * (ascending ? 1 : -1);
        });
      }
      if (this.max !== null) selected = selected.slice(0, this.max);
      return this.shape(withRelations(selected, this.columns));
    }

    const incoming = Array.isArray(this.payload) ? this.payload : this.payload ? [this.payload] : [];

    if (this.action === "insert" || this.action === "upsert") {
      const written: Row[] = [];
      let next = rows;
      for (const value of incoming) {
        const existingIndex =
          this.action === "upsert"
            ? next.findIndex((row) => this.onConflict.every((c) => String(row[c]) === String(value[c])))
            : -1;
        if (existingIndex >= 0) {
          const merged = { ...next[existingIndex], ...value, updated_at: now };
          next = next.map((row, index) => (index === existingIndex ? merged : row));
          written.push(merged);
        } else {
          const created = { id: crypto.randomUUID(), created_at: now, updated_at: now, ...value };
          next = [...next, created];
          written.push(created);
        }
      }
      writeTable(this.table, next);
      return this.returning ? this.shape(written) : { data: null as T, error: null };
    }

    if (this.action === "update") {
      const written: Row[] = [];
      const next = rows.map((row) => {
        if (!matches(row, this.filters)) return row;
        const updated = { ...row, ...(this.payload as Row), updated_at: now };
        written.push(updated);
        return updated;
      });
      writeTable(this.table, next);
      return this.returning ? this.shape(written) : { data: null as T, error: null };
    }

    const kept = rows.filter((row) => !matches(row, this.filters));
    writeTable(this.table, kept);
    return { data: null as T, error: null };
  }

  then<R1 = Result<T>, R2 = never>(
    onfulfilled?: ((value: Result<T>) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null
  ): PromiseLike<R1 | R2> {
    let result: Result<T>;
    try {
      result = this.execute();
    } catch (error) {
      result = {
        data: null as T,
        error: { message: error instanceof Error ? error.message : "Could not save on this device" },
      };
    }
    return Promise.resolve(result).then(onfulfilled, onrejected);
  }
}

export const db = {
  from<T = any>(table: string) {
    return new Query<T>(table);
  },
};

/** Everything the Pro workspace stores on this device, for backup or moving devices. */
export function exportLocalData() {
  const tables: Record<string, Row[]> = {};
  for (const table of PERSISTED_TABLES) tables[table] = readTable(table);
  return { app: "plantastichaven-pro", version: 1, exportedAt: new Date().toISOString(), tables };
}

type BackupTable = typeof PERSISTED_TABLES[number];
type ValidatedBackup = {tables: Record<BackupTable, Row[]>; count: number};
export const MAX_BACKUP_BYTES = 12 * 1024 * 1024;

const isRow = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));
function boundedText(value: unknown, max: number, label: string, required = false): string | null {
  if (value == null || value === "") {
    if (required) throw new Error("Missing " + label + ".");
    return null;
  }
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) {
    throw new Error("Invalid " + label + ".");
  }
  return value;
}
function backupDate(value: unknown, label: string): string | null {
  const date = boundedText(value, 80, label);
  if (date && !Number.isFinite(Date.parse(date))) throw new Error("Invalid " + label + ".");
  return date;
}
function normalizeBackupRow(table: BackupTable, value: unknown, owner: string): Row {
  if (!isRow(value)) throw new Error("Invalid record in " + table + ".");
  if (table === "profile") {
    return {user_id: owner, display_name: boundedText(value.display_name, 160, "display name")};
  }
  const base: Row = {
    id: boundedText(value.id, 180, "record ID", true),
    user_id: owner,
    created_at: backupDate(value.created_at, "created date") || new Date().toISOString(),
    updated_at: backupDate(value.updated_at, "updated date") || new Date().toISOString(),
  };
  if (table === "user_plants") {
    const score = value.health_score;
    if (score != null && (typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 100)) throw new Error("Invalid health observation.");
    const interval = value.water_interval_days ?? 7;
    if (typeof interval !== "number" || !Number.isInteger(interval) || interval < 1 || interval > 60) throw new Error("Invalid reminder interval.");
    const photo = boundedText(value.photo_url, 1_800_000, "plant photo");
    if (photo && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo)) throw new Error("Invalid photo format in backup.");
    return {...base,
      nickname: boundedText(value.nickname, 180, "plant name", true),
      location: boundedText(value.location, 160, "location") || "Indoor",
      room: boundedText(value.room, 180, "room"),
      notes: boundedText(value.notes, 24000, "plant notes"),
      health_score: score ?? null,
      last_watered: backupDate(value.last_watered, "last watering date"),
      next_water_date: backupDate(value.next_water_date, "next check date"),
      water_interval_days: interval,
      plant_id: boundedText(value.plant_id, 180, "catalog ID"),
      photo_url: photo,
      last_checked: backupDate(value.last_checked, "last check date"),
    };
  }
  if (table === "plant_journal_entries") {
    return {...base, user_plant_id: boundedText(value.user_plant_id, 180, "journal plant ID", true),
      note: boundedText(value.note, 24000, "journal note", true),
      milestone_type: boundedText(value.milestone_type, 80, "journal type") || "general"};
  }
  const index = value.lesson_index;
  if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index > 10000) throw new Error("Invalid lesson index.");
  return {...base, course_id: boundedText(value.course_id, 180, "course ID", true), lesson_index: index};
}
function validateBackup(data: unknown, owner: string): ValidatedBackup {
  if (!isRow(data) || data.app !== "plantastichaven-pro" || data.version !== 1 || !isRow(data.tables)) {
    throw new Error("This file is not a supported PlantasticHaven Pro backup (version 1).");
  }
  const tables = {} as Record<BackupTable, Row[]>;
  let count = 0;
  for (const table of PERSISTED_TABLES) {
    const rows = data.tables[table];
    if (!Array.isArray(rows) || rows.length > 20000 || (table === "profile" && rows.length > 1)) {
      throw new Error("Missing or invalid table: " + table + ".");
    }
    const normalized = rows.map(row => normalizeBackupRow(table, row, owner));
    if (table !== "profile" && new Set(normalized.map(row => row.id)).size !== normalized.length) {
      throw new Error("Duplicate record IDs in " + table + ".");
    }
    tables[table] = normalized;
    count += normalized.length;
  }
  // Old versions could leave orphaned journal entries when deleting plants.
  // Preserve those entries in the backup rather than silently destroying them.
  return {tables, count};
}
export function inspectLocalBackup(data: unknown) {
  const result = validateBackup(data, localUserId());
  return {count: result.count, plants: result.tables.user_plants.length,
    journalEntries: result.tables.plant_journal_entries.length,
    lessons: result.tables.lesson_progress.length};
}
export function importLocalData(data: unknown): number {
  // Validate all tables before touching existing data; never import a Pro license.
  const validated = validateBackup(data, localUserId());
  const keys = PERSISTED_TABLES.map(table => TABLE_PREFIX + table);
  const previous = keys.map(key => localStorage.getItem(key));
  const next = PERSISTED_TABLES.map(table => JSON.stringify(validated.tables[table]));
  try {
    // Remove old values first to avoid needing two copies under the quota.
    keys.forEach(key => localStorage.removeItem(key));
    keys.forEach((key, index) => localStorage.setItem(key, next[index]));
  } catch {
    try {
      keys.forEach(key => localStorage.removeItem(key));
      keys.forEach((key, index) => {if (previous[index] !== null) localStorage.setItem(key, previous[index]!);});
    } catch {
      throw new Error("Storage failed during restore and rollback. Use the backup you downloaded before restoring.");
    }
    throw new Error("The backup could not fit in browser storage. Your previous records have been restored.");
  }
  return validated.count;
}
