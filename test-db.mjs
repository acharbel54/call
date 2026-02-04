#!/usr/bin/env node

/**
 * Test script to check database connection and agent data
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testDatabase() {
  console.log('🔍 Testing database connection...');
  
  try {
    // Test basic connection
    const { data, error } = await supabase
      .from('agents')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Database connection error:', error);
      return;
    }

    console.log('✅ Database connection successful');

    // Check if agents table exists and has data
    const { data: agents, error: agentsError } = await supabase
      .from('agents')
      .select('*');

    if (agentsError) {
      console.error('❌ Error fetching agents:', agentsError);
      return;
    }

    console.log(`📊 Found ${agents?.length || 0} agents in database:`);
    
    if (agents && agents.length > 0) {
      agents.forEach(agent => {
        console.log(`   • ${agent.name} (${agent.extension}) - ${agent.email} - ${agent.status}`);
      });
    } else {
      console.log('⚠️  No agents found in database');
      console.log('💡 You may need to run the database migrations');
    }

    // Check for specific admin agent
    const { data: admin, error: adminError } = await supabase
      .from('agents')
      .select('*')
      .eq('email', 'awa.diop@callcenter.sn')
      .single();

    if (adminError) {
      console.log('❌ Admin agent not found:', adminError.message);
    } else {
      console.log('✅ Admin agent found:', admin.name);
      console.log('🔐 Password hash exists:', !!admin.password_hash);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

testDatabase();