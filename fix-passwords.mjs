#!/usr/bin/env node

/**
 * Fix password hashes in database
 */

import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function fixPasswords() {
  console.log('🔐 Fixing password hashes...');
  
  try {
    // Generate proper bcrypt hash for 'password123'
    const hashedPassword = await bcrypt.hash('password123', 12);
    console.log('✅ Generated password hash');

    // Get all agents
    const { data: agents, error } = await supabase
      .from('agents')
      .select('*');

    if (error) {
      console.error('❌ Error fetching agents:', error);
      return;
    }

    console.log(`📊 Found ${agents.length} agents to update`);

    // Update each agent's password
    for (const agent of agents) {
      const { error: updateError } = await supabase
        .from('agents')
        .update({ password_hash: hashedPassword })
        .eq('id', agent.id);

      if (updateError) {
        console.error(`❌ Error updating ${agent.name}:`, updateError);
      } else {
        console.log(`✅ Updated password for ${agent.name} (${agent.email})`);
      }
    }

    // Test the password verification
    console.log('\n🧪 Testing password verification...');
    
    const { data: testAgent } = await supabase
      .from('agents')
      .select('*')
      .eq('email', 'awa.diop@callcenter.sn')
      .single();

    if (testAgent) {
      const isValid = await bcrypt.compare('password123', testAgent.password_hash);
      console.log(`🔓 Password test for ${testAgent.name}: ${isValid ? '✅ VALID' : '❌ INVALID'}`);
      
      if (isValid) {
        console.log('\n🎉 Password fix successful!');
        console.log('📝 You can now login with:');
        console.log('   Admin: awa.diop@callcenter.sn / password123');
        console.log('   Agent: mamadou.ndiaye@callcenter.sn / password123');
      } else {
        console.log('\n❌ Password fix failed - verification still fails');
      }
    }

  } catch (error) {
    console.error('❌ Error fixing passwords:', error);
  }
}

fixPasswords();