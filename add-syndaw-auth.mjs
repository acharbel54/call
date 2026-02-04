#!/usr/bin/env node

/**
 * Add Syndaw and Medoune to Authentication System
 * Adds proper authentication credentials for syndaw and medoune
 */

import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

console.log('🔐 Adding Syndaw and Medoune to authentication system...\n');

async function addAuthUsers() {
  try {
    // Hash password
    const password = await bcrypt.hash('agent123', 10);
    
    // Update syndaw agent with auth info
    console.log('📝 Adding authentication for Syndaw...');
    const { error: syndawError } = await supabase
      .from('agents')
      .update({
        email: 'syndaw@callcenter.sn',
        password_hash: password,
        role: 'agent',
        department: 'Sales',
        phone: '+221 77 123 45 67',
        is_active: true,
        updated_at: new Date().toISOString()
      })
      .eq('extension', 'syndaw');
    
    if (syndawError) {
      console.error('❌ Error updating Syndaw:', syndawError.message);
    } else {
      console.log('✅ Syndaw authentication added');
    }
    
    // Update medoune agent with auth info
    console.log('📝 Adding authentication for Medoune...');
    const { error: medouneError } = await supabase
      .from('agents')
      .update({
        email: 'medoune@callcenter.sn',
        password_hash: password,
        role: 'agent',
        department: 'Support',
        phone: '+221 78 234 56 78',
        is_active: true,
        updated_at: new Date().toISOString()
      })
      .eq('extension', 'medoune');
    
    if (medouneError) {
      console.error('❌ Error updating Medoune:', medouneError.message);
    } else {
      console.log('✅ Medoune authentication added');
    }
    
    // Verify the agents were updated
    console.log('\n🔍 Verifying agents...');
    const { data: agents, error: fetchError } = await supabase
      .from('agents')
      .select('name, extension, email, role, department')
      .in('extension', ['syndaw', 'medoune']);
    
    if (fetchError) {
      console.error('❌ Error fetching agents:', fetchError.message);
    } else {
      console.log('📋 Updated agents:');
      agents.forEach(agent => {
        console.log(`   ${agent.name} (${agent.extension}): ${agent.email} - ${agent.role} in ${agent.department}`);
      });
    }
    
    console.log('\n🎉 Authentication setup complete!');
    console.log('\n📋 Login credentials:');
    console.log('   Syndaw: syndaw@callcenter.sn / agent123');
    console.log('   Medoune: medoune@callcenter.sn / agent123');
    console.log('\n🎯 Now you can:');
    console.log('   1. Login to dashboard with these credentials');
    console.log('   2. Make calls from syndaw2 to syndaw');
    console.log('   3. See real-time call activity');
    
  } catch (error) {
    console.error('💥 Setup failed:', error.message);
  }
}

addAuthUsers();