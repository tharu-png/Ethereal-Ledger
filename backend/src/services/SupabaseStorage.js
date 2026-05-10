import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://spjmqhlbiwrbmzyoionp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNwam1xaGxiaXdyYm16eW9pb25wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYwMDM2MjEsImV4cCI6MjA5MTU3OTYyMX0.L7LkQucEqcCZNnjh8JGEGpAeLFmyO2mR7TB3YZJpOhA';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Convert camelCase JS object to snake_case for Supabase columns.
 */
function toSnakeCase(data) {
  // Whitelist of columns that actually exist in the Supabase 'subscriptions' table
  const colMap = {
    id: 'id',
    userId: 'user_id',
    name: 'name',
    amount: 'amount',
    billingCycle: 'billing_cycle',
    nextBillingDate: 'next_billing_date',
    status: 'status',
    categoryId: 'category_id',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  };

  const result = {};

  // 1. Process standard columns from whitelist
  for (const [key, dbCol] of Object.entries(colMap)) {
    if (data[key] !== undefined) {
      result[dbCol] = data[key];
    }
  }

  // 2. Process special flattened fields (notificationSettings)
  if (data.notificationSettings && typeof data.notificationSettings === 'object') {
    const ns = data.notificationSettings;
    if (ns.enabled !== undefined) result.notification_enabled = ns.enabled;
    if (ns.daysBefore !== undefined) result.notification_days_before = ns.daysBefore;
  }

  // NOTE: fields like 'currency', 'icon', 'planName', 'startDate', 'metadata' 
  // are intentionally EXCLUDED because they don't exist in the DB schema.

  return result;
}

/**
 * Convert snake_case Supabase row back to camelCase JS object.
 */
function toCamelCase(data) {
  if (!data) return data;
  const result = { ...data };

  if (result.user_id !== undefined) { result.userId = result.user_id; delete result.user_id; }
  if (result.category_id !== undefined) { result.categoryId = result.category_id; delete result.category_id; }
  if (result.billing_cycle !== undefined) { result.billingCycle = result.billing_cycle; delete result.billing_cycle; }
  if (result.next_billing_date !== undefined) { result.nextBillingDate = result.next_billing_date; delete result.next_billing_date; }
  if (result.start_date !== undefined) { result.startDate = result.start_date; delete result.start_date; }
  if (result.plan_name !== undefined) { result.planName = result.plan_name; delete result.plan_name; }
  if (result.created_at !== undefined) { result.createdAt = result.created_at; delete result.created_at; }
  if (result.updated_at !== undefined) { result.updatedAt = result.updated_at; delete result.updated_at; }

  // Reconstruct notificationSettings from flat columns
  if (result.notification_enabled !== undefined || result.notification_days_before !== undefined) {
    result.notificationSettings = {
      enabled: result.notification_enabled ?? true,
      daysBefore: result.notification_days_before ?? 3,
    };
    delete result.notification_enabled;
    delete result.notification_days_before;
  }

  return result;
}

export class SupabaseStorage {
  constructor(entityName) {
    this.entityName = entityName;
  }

  async findAll(filter = {}) {
    try {
      let query = supabase.from(this.entityName).select('*');

      // Convert camelCase filter keys to snake_case before applying
      const snakeFilter = toSnakeCase(filter);

      // Apply filters using snake_case column names
      for (const [key, value] of Object.entries(snakeFilter)) {
        if (value !== undefined && value !== null) {
          query = query.eq(key, value);
        }
      }

      const { data, error } = await query;
      if (error) throw error;

      return (data || []).map(toCamelCase);
    } catch (error) {
      console.error(`Error fetching ${this.entityName}:`, error);
      throw error;
    }
  }

  async findById(id) {
    try {
      const { data, error } = await supabase
        .from(this.entityName)
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return null; // Not found
        throw error;
      }
      return toCamelCase(data);
    } catch (error) {
      console.error(`Error finding ${this.entityName} by id:`, error);
      throw error;
    }
  }

  async findOne(filter) {
    try {
      let query = supabase.from(this.entityName).select('*');

      const snakeFilter = toSnakeCase(filter);
      for (const [key, value] of Object.entries(snakeFilter)) {
        query = query.eq(key, value);
      }

      const { data, error } = await query.single();

      if (error) {
        if (error.code === 'PGRST116') return null; // Not found
        throw error;
      }
      return toCamelCase(data);
    } catch (error) {
      console.error(`Error finding ${this.entityName}:`, error);
      throw error;
    }
  }

  async create(data) {
    try {
      const supabaseData = toSnakeCase(data);

      const { data: result, error } = await supabase
        .from(this.entityName)
        .insert(supabaseData)
        .select()
        .single();

      if (error) throw error;
      return toCamelCase(result);
    } catch (error) {
      console.error(`Error creating ${this.entityName}:`, error);
      throw error;
    }
  }

  async update(id, data) {
    try {
      // Don't overwrite id, createdAt, userId on update
      const { id: _id, userId: _userId, createdAt: _createdAt, ...safeData } = data;
      const supabaseData = toSnakeCase(safeData);
      supabaseData.updated_at = new Date().toISOString();

      const { data: result, error } = await supabase
        .from(this.entityName)
        .update(supabaseData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return toCamelCase(result);
    } catch (error) {
      console.error(`Error updating ${this.entityName}:`, error);
      throw error;
    }
  }

  async delete(id) {
    try {
      const { error } = await supabase
        .from(this.entityName)
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error(`Error deleting ${this.entityName}:`, error);
      throw error;
    }
  }
}
