#!/usr/bin/env node

/**
 * Update Database Schema
 * Adds called_number column to calls table
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

console.log('🔧 Updating database schema...\n');

async function updateSchema() {
  try {
    // Add called_number column
    const { error } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE calls ADD COLUMN IF NOT EXISTS called_number text;'
    });
    
    if (error) {
      console.error('❌ Error updating schema:', error.message);
    } else {
      console.log('✅ Database schema updated successfully');
      console.log('   Added called_number column to calls table');
    }
    
  } catch (error) {
    console.error('💥 Update failed:', error.message);
  }
}

updateSchema();