import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://spjmqhlbiwrbmzyoionp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdGFwaWQyZyIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdGFwaWQyZyIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdGFwaWQyZyIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdGFwaWQyZyIsInR5cCI6IkpXVCJ9.L7LkQucEqcCZNnjh8L7kQucEqcCZNnjh8';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export class SupabaseStorageFixed {
  constructor(entityName) {
    this.entityName = entityName;
  }

  async findAll(filter = {}) {
    try {
      let query = supabase.from(this.entityName).select('*');
      
      // Apply filters
      if (filter.user_id) {
        query = query.eq('user_id', filter.user_id);
      }
      if (filter.status) {
        query = query.eq('status', filter.status);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      // Convert snake_case to camelCase for frontend
      return (data || []).map(item => {
        const converted = { ...item };
        if (converted.created_at) {
          converted.createdAt = converted.created_at;
          delete converted.created_at;
        }
        if (converted.updated_at) {
          converted.updatedAt = converted.updated_at;
          delete converted.updated_at;
        }
        if (converted.next_billing_date) {
          converted.nextBillingDate = converted.next_billing_date;
          delete converted.next_billing_date;
        }
        if (converted.billing_cycle) {
          converted.billingCycle = converted.billing_cycle;
          delete converted.billing_cycle;
        }
        return converted;
      });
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
      return data;
    } catch (error) {
      console.error(`Error finding ${this.entityName} by id:`, error);
      throw error;
    }
  }

  async findOne(filter) {
    try {
      let query = supabase.from(this.entityName).select('*');
      
      // Apply filters
      Object.entries(filter).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
      
      const { data, error } = await query.single();
      
      if (error) {
        if (error.code === 'PGRST116') return null; // Not found
        throw error;
      }
      return data;
    } catch (error) {
      console.error(`Error finding ${this.entityName}:`, error);
      throw error;
    }
  }

  async create(data) {
    try {
      // Convert camelCase to snake_case for Supabase
      const supabaseData = { ...data };
      if (supabaseData.createdAt) {
        supabaseData.created_at = supabaseData.createdAt;
        delete supabaseData.createdAt;
      }
      if (supabaseData.updatedAt) {
        supabaseData.updated_at = supabaseData.updatedAt;
        delete supabaseData.updatedAt;
      }
      if (supabaseData.nextBillingDate) {
        supabaseData.next_billing_date = supabaseData.nextBillingDate;
        delete supabaseData.nextBillingDate;
      }
      if (supabaseData.billingCycle) {
        supabaseData.billing_cycle = supabaseData.billingCycle;
        delete supabaseData.billingCycle;
      }
      
      const { data: result, error } = await supabase
        .from(this.entityName)
        .insert(supabaseData)
        .select()
        .single();
      
      if (error) throw error;
      return result;
    } catch (error) {
      console.error(`Error creating ${this.entityName}:`, error);
      throw error;
    }
  }

  async update(id, data) {
    try {
      // Convert camelCase to snake_case for Supabase
      const supabaseData = { ...data };
      if (supabaseData.createdAt) {
        supabaseData.created_at = supabaseData.createdAt;
        delete supabaseData.createdAt;
      }
      if (supabaseData.updatedAt) {
        supabaseData.updated_at = supabaseData.updatedAt;
        delete supabaseData.updatedAt;
      }
      if (supabaseData.nextBillingDate) {
        supabaseData.next_billing_date = supabaseData.nextBillingDate;
        delete supabaseData.nextBillingDate;
      }
      if (supabaseData.billingCycle) {
        supabaseData.billing_cycle = supabaseData.billingCycle;
        delete supabaseData.billingCycle;
      }
      
      const { data: result, error } = await supabase
        .from(this.entityName)
        .update(supabaseData)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return result;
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
