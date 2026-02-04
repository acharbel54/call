#!/usr/bin/env node

/**
 * Database setup script - Creates tables and initial data
 */

import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function setupDatabase() {
  console.log('🚀 Setting up database...');
  
  try {
    // First, let's try to create the agents table using raw SQL
    console.log('📋 Creating agents table...');
    
    const createAgentsTable = `
      CREATE TABLE IF NOT EXISTS agents (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        extension text UNIQUE NOT NULL,
        status text NOT NULL DEFAULT 'unavailable',
        current_call_id uuid,
        pause_reason text,
        login_time timestamptz,
        updated_at timestamptz DEFAULT now(),
        created_at timestamptz DEFAULT now(),
        email text UNIQUE,
        password_hash text,
        role text DEFAULT 'agent',
        department text,
        phone text,
        hire_date date DEFAULT CURRENT_DATE,
        is_active boolean DEFAULT true,
        last_login timestamptz
      );
    `;

    const { error: tableError } = await supabase.rpc('exec_sql', { 
      sql: createAgentsTable 
    });

    if (tableError) {
      console.log('⚠️  Could not create table via RPC, trying direct insert...');
    } else {
      console.log('✅ Agents table created successfully');
    }

    // Create calls table
    console.log('📋 Creating calls table...');
    
    const createCallsTable = `
      CREATE TABLE IF NOT EXISTS calls (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        call_id text UNIQUE NOT NULL,
        caller_number text NOT NULL,
        queue text NOT NULL,
        status text NOT NULL DEFAULT 'queued',
        agent_id uuid REFERENCES agents(id),
        queue_time integer DEFAULT 0,
        talk_time integer DEFAULT 0,
        wait_start timestamptz DEFAULT now(),
        answered_at timestamptz,
        ended_at timestamptz,
        created_at timestamptz DEFAULT now()
      );
    `;

    const { error: callsError } = await supabase.rpc('exec_sql', { 
      sql: createCallsTable 
    });

    if (!callsError) {
      console.log('✅ Calls table created successfully');
    }

    // Now let's try to insert the Senegalese agents
    console.log('👥 Creating Senegalese agents...');

    const hashedPassword = await bcrypt.hash('password123', 12);

    const agents = [
      {
        name: 'Awa Diop',
        extension: '101',
        email: 'awa.diop@callcenter.sn',
        password_hash: hashedPassword,
        role: 'admin',
        department: 'Sales',
        phone: '+221 77 123 45 67',
        status: 'available'
      },
      {
        name: 'Mamadou Ndiaye',
        extension: '102',
        email: 'mamadou.ndiaye@callcenter.sn',
        password_hash: hashedPassword,
        role: 'agent',
        department: 'Sales',
        phone: '+221 78 234 56 78',
        status: 'available'
      },
      {
        name: 'Fatou Fall',
        extension: '103',
        email: 'fatou.fall@callcenter.sn',
        password_hash: hashedPassword,
        role: 'agent',
        department: 'Support',
        phone: '+221 76 345 67 89',
        status: 'available'
      },
      {
        name: 'Ousmane Seck',
        extension: '104',
        email: 'ousmane.seck@callcenter.sn',
        password_hash: hashedPassword,
        role: 'agent',
        department: 'Support',
        phone: '+221 77 456 78 90',
        status: 'paused'
      },
      {
        name: 'Aminata Ba',
        extension: '105',
        email: 'aminata.ba@callcenter.sn',
        password_hash: hashedPassword,
        role: 'agent',
        department: 'Accounting',
        phone: '+221 78 567 89 01',
        status: 'available'
      }
    ];

    // Try to insert agents one by one
    for (const agent of agents) {
      const { data, error } = await supabase
        .from('agents')
        .upsert(agent, { onConflict: 'extension' })
        .select();

      if (error) {
        console.log(`❌ Error creating agent ${agent.name}:`, error.message);
      } else {
        console.log(`✅ Created agent: ${agent.name} (${agent.extension})`);
      }
    }

    // Test login
    console.log('\n🔐 Testing login...');
    const { data: testAgent } = await supabase
      .from('agents')
      .select('*')
      .eq('email', 'awa.diop@callcenter.sn')
      .single();

    if (testAgent) {
      console.log('✅ Admin agent found:', testAgent.name);
      console.log('🔑 Password hash exists:', !!testAgent.password_hash);
      
      // Test password verification
      const isValid = await bcrypt.compare('password123', testAgent.password_hash);
      console.log('🔓 Password verification:', isValid ? '✅ Valid' : '❌ Invalid');
    } else {
      console.log('❌ Admin agent not found');
    }

    console.log('\n🎉 Database setup complete!');
    console.log('📝 Login credentials:');
    console.log('   Admin: awa.diop@callcenter.sn / password123');
    console.log('   Agent: mamadou.ndiaye@callcenter.sn / password123');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

setupDatabase();