import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL || import.meta.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || import.meta.env.SUPABASE_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;
const supabaseServiceKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export const workingKey = (supabaseServiceKey && supabaseServiceKey !== 'eyJ...' && !supabaseServiceKey.includes('service-role-key'))
  ? supabaseServiceKey
  : (supabaseAnonKey && supabaseAnonKey !== 'eyJ...' ? supabaseAnonKey : null);

// Check if credentials are set and are not placeholders
export const isSupabaseConfigured = !!(
  supabaseUrl &&
  !supabaseUrl.includes('your-project') &&
  workingKey
);

// Local JSON file database helper for mock fallback
const MOCK_DB_PATH = path.join(process.cwd(), '.mock_db.json');

function readMockDb() {
  try {
    if (fs.existsSync(MOCK_DB_PATH)) {
      return JSON.parse(fs.readFileSync(MOCK_DB_PATH, 'utf8'));
    }
  } catch (e) {
    // Ignore
  }
  return {
    users: [],
    user_settings: [],
    api_keys: [],
    usage_logs: []
  };
}

function writeMockDb(data: any) {
  try {
    fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    // Ignore
  }
}

class MockSupabaseQueryBuilder {
  private table: string;
  private filters: Array<{ type: 'eq' | 'gte'; column: string; value: any }> = [];
  private updateValues: any = null;
  private isDelete = false;
  private sortCol: string | null = null;
  private sortAsc = true;

  constructor(table: string) {
    this.table = table;
  }

  select(fields = '*') {
    return this;
  }

  async insert(values: any) {
    const db = readMockDb();
    const tableData = db[this.table] || [];
    const newItems = Array.isArray(values) ? values : [values];
    newItems.forEach((item: any) => {
      const newItem = { ...item };
      if (!newItem.id && this.table !== 'user_settings') {
        newItem.id = Math.random().toString(36).substring(2, 11);
      }
      if (!newItem.created_at) {
        newItem.created_at = new Date().toISOString();
      }
      tableData.push(newItem);
    });
    db[this.table] = tableData;
    writeMockDb(db);
    return { data: values, error: null };
  }

  update(values: any) {
    this.updateValues = values;
    return this;
  }

  delete() {
    this.isDelete = true;
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push({ type: 'eq', column, value });
    return this;
  }

  gte(column: string, value: any) {
    this.filters.push({ type: 'gte', column, value });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.sortCol = column;
    this.sortAsc = options?.ascending ?? true;
    return this;
  }

  private execute() {
    const db = readMockDb();
    let tableData = db[this.table] || [];

    if (this.updateValues) {
      let updatedRows: any[] = [];
      tableData = tableData.map((row: any) => {
        const matches = this.filters.every(f => {
          if (f.type === 'eq') return row[f.column] === f.value;
          if (f.type === 'gte') return row[f.column] >= f.value;
          return true;
        });
        if (matches) {
          const updated = { ...row, ...this.updateValues };
          updatedRows.push(updated);
          return updated;
        }
        return row;
      });
      db[this.table] = tableData;
      writeMockDb(db);
      return { data: updatedRows, error: null };
    }

    if (this.isDelete) {
      let deletedRows: any[] = [];
      tableData = tableData.filter((row: any) => {
        const matches = this.filters.every(f => {
          if (f.type === 'eq') return row[f.column] === f.value;
          if (f.type === 'gte') return row[f.column] >= f.value;
          return true;
        });
        if (matches) {
          deletedRows.push(row);
          return false;
        }
        return true;
      });
      db[this.table] = tableData;
      writeMockDb(db);
      return { data: deletedRows, error: null };
    }

    let filteredData = tableData.filter((row: any) => {
      return this.filters.every(f => {
        if (f.type === 'eq') return row[f.column] === f.value;
        if (f.type === 'gte') return row[f.column] >= f.value;
        return true;
      });
    });

    if (this.sortCol) {
      const col = this.sortCol;
      const asc = this.sortAsc;
      filteredData.sort((a: any, b: any) => {
        if (a[col] < b[col]) return asc ? -1 : 1;
        if (a[col] > b[col]) return asc ? 1 : -1;
        return 0;
      });
    }

    return { data: filteredData, error: null };
  }

  then(onfulfilled?: (value: any) => any) {
    const res = this.execute();
    return Promise.resolve(res).then(onfulfilled);
  }

  async single() {
    const { data } = this.execute();
    const first = data && data[0];
    return { data: first || null, error: first ? null : { message: 'Not found' } };
  }

  async maybeSingle() {
    const { data } = this.execute();
    const first = data && data[0];
    return { data: first || null, error: null };
  }
}

class FallbackSupabaseQueryBuilder {
  private table: string;
  private realBuilder: any;
  private mockBuilder: any;
  private operation: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private insertValues: any = null;
  private updateValues: any = null;

  constructor(table: string, realClient: any) {
    this.table = table;
    this.realBuilder = realClient.from(table);
    this.mockBuilder = new MockSupabaseQueryBuilder(table);
  }

  select(fields = '*') {
    this.realBuilder = this.realBuilder.select(fields);
    this.mockBuilder = this.mockBuilder.select(fields);
    return this;
  }

  insert(values: any) {
    this.operation = 'insert';
    this.insertValues = values;
    return this;
  }

  update(values: any) {
    this.operation = 'update';
    this.updateValues = values;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(column: string, value: any) {
    this.realBuilder = this.realBuilder.eq(column, value);
    this.mockBuilder = this.mockBuilder.eq(column, value);
    return this;
  }

  gte(column: string, value: any) {
    this.realBuilder = this.realBuilder.gte(column, value);
    this.mockBuilder = this.mockBuilder.gte(column, value);
    return this;
  }

  order(column: string, options?: any) {
    this.realBuilder = this.realBuilder.order(column, options);
    this.mockBuilder = this.mockBuilder.order(column, options);
    return this;
  }

  async then(onfulfilled?: (value: any) => any) {
    try {
      let res;
      if (this.operation === 'insert') {
        res = await this.realBuilder.insert(this.insertValues);
      } else if (this.operation === 'update') {
        res = await this.realBuilder.update(this.updateValues);
      } else if (this.operation === 'delete') {
        res = await this.realBuilder.delete();
      } else {
        res = await this.realBuilder;
      }

      if (res && res.error) {
        const mockRes = await this.executeMock();
        return onfulfilled ? onfulfilled(mockRes) : mockRes;
      }
      return onfulfilled ? onfulfilled(res) : res;
    } catch (e) {
      const mockRes = await this.executeMock();
      return onfulfilled ? onfulfilled(mockRes) : mockRes;
    }
  }

  private async executeMock() {
    if (this.operation === 'insert') {
      return await this.mockBuilder.insert(this.insertValues);
    } else if (this.operation === 'update') {
      this.mockBuilder.update(this.updateValues);
      return await this.mockBuilder;
    } else if (this.operation === 'delete') {
      this.mockBuilder.delete();
      return await this.mockBuilder;
    } else {
      return await this.mockBuilder;
    }
  }

  async single() {
    try {
      const res = await this.realBuilder.single();
      if (res && res.error) {
        return await this.executeMockSingle(true);
      }
      return res;
    } catch (e) {
      return await this.executeMockSingle(true);
    }
  }

  async maybeSingle() {
    try {
      const res = await this.realBuilder.maybeSingle();
      if (res && res.error) {
        return await this.executeMockSingle(false);
      }
      return res;
    } catch (e) {
      return await this.executeMockSingle(false);
    }
  }

  private async executeMockSingle(isSingle: boolean) {
    const mockQuery = await this.executeMock();
    const first = mockQuery.data && mockQuery.data[0];
    if (isSingle) {
      return { data: first || null, error: first ? null : { message: 'Not found' } };
    }
    return { data: first || null, error: null };
  }
}

const realSupabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, workingKey!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

class FallbackSupabaseClient {
  from(table: string) {
    if (realSupabase) {
      return new FallbackSupabaseQueryBuilder(table, realSupabase);
    }
    return new MockSupabaseQueryBuilder(table);
  }
}

// Create fallback client
export const supabase = new FallbackSupabaseClient() as any;

// Database interfaces for clean typings
export interface DbUser {
  id: string;
  email: string;
  display_name: string | null;
  drive_connected: boolean;
  drive_email: string | null;
  drive_refresh_token: string | null;
  monthly_cap_usd: number;
  created_at: string;
  updated_at: string;
}

export interface DbApiKey {
  id: string;
  user_id: string;
  provider: 'openai' | 'anthropic' | 'google' | 'openrouter' | 'nvidia' | 'mistral' | 'cohere';
  key_encrypted: string;
  key_hint: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DbUsageLog {
  id: string;
  user_id: string;
  provider: string;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: number;
  created_at: string;
}

export interface DbUserSettings {
  user_id: string;
  theme: string;
  font_size: string;
  monthly_cap_usd: number;
  billing_alert_pct: number;
}

