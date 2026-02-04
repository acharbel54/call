#!/usr/bin/env node

/**
 * Setup Syndaw as Agent
 * Adds syndaw and medoune as agents in the database
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

console.log('👤 Setting up Syndaw and Medoune as agents...\n');

async function setupAgents() {
  try {
    // Agent data (without password - that's in auth system)
    const agents = [
      {
        name: 'Syndaw Agent',
        extension: 'syndaw',
        status: 'available'
      },
      {
        name: 'Medoune Agent', 
        extension: 'medoune',
        status: 'available'
      }
    ];
    
    // Insert or update agents
    for (const agent of agents) {
      console.log(`📝 Setting up agent: ${agent.name} (${agent.extension})`);
      
      // Check if agent exists
      const { data: existing } = await supabase
        .from('agents')
        .select('id')
        .eq('extension', agent.extension)
        .maybeSingle();
      
      if (existing) {
        // Update existing agent
        const { error } = await supabase
          .from('agents')
          .update({
            name: agent.name,
            status: agent.status,
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);
          
        if (error) {
          console.error(`❌ Error updating ${agent.name}:`, error.message);
        } else {
          console.log(`✅ Updated agent: ${agent.name}`);
        }
      } else {
        // Insert new agent
        const { error } = await supabase
          .from('agents')
          .insert(agent);
          
        if (error) {
          console.error(`❌ Error creating ${agent.name}:`, error.message);
        } else {
          console.log(`✅ Created agent: ${agent.name}`);
        }
      }
    }
    
    console.log('\n🎉 Agent setup complete!');
    console.log('\n🎯 Test scenario:');
    console.log('   1. syndaw2 calls syndaw (client → agent)');
    console.log('   2. If syndaw is busy, call transfers to medoune');
    console.log('   3. Dashboard shows real-time call activity');
    console.log('\n📱 SIP Extensions:');
    console.log('   syndaw = Agent (receives calls)');
    console.log('   syndaw2 = Client (makes calls)');
    console.log('   medoune = Backup agent (overflow)');
    
  } catch (error) {
    console.error('💥 Setup failed:', error.message);
  }
}

setupAgents();