#!/usr/bin/env node

/**
 * Cleanup Active Calls
 * Removes duplicate/stuck calls from the database
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

console.log('🧹 Cleaning up active calls...\n');

async function cleanupCalls() {
  try {
    // Delete all active/ringing calls to start fresh
    const { error } = await supabase
      .from('calls')
      .delete()
      .in('status', ['active', 'ringing', 'dialing']);
    
    if (error) {
      console.error('❌ Error cleaning up calls:', error.message);
    } else {
      console.log('✅ Cleaned up active calls');
      console.log('   Removed all active/ringing/dialing calls');
      console.log('   Ready for fresh call testing');
    }
    
  } catch (error) {
    console.error('💥 Cleanup failed:', error.message);
  }
}

cleanupCalls();