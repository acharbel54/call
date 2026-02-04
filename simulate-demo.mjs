#!/usr/bin/env node

/**
 * Call Center Demo Simulation Script
 * 
 * This script automatically simulates a realistic call center scenario:
 * 1. Generates incoming calls to different queues
 * 2. Simulates agents answering calls with realistic delays
 * 3. Simulates call completions and some abandonments
 * 4. Provides realistic timing and pauses for demo purposes
 */

import http from 'http';
import https from 'https';
import { URL } from 'url';

const API_BASE = process.env.API_URL || 'http://localhost:3001';

// Demo configuration
const DEMO_CONFIG = {
  totalCalls: 8,
  queues: ['Sales', 'Support', 'Accounting'],
  agents: ['101', '102', '103', '104', '105'],
  callInterval: 2000,      // 2 seconds between calls
  answerDelay: 3000,       // 3 seconds before agent answers (now handled automatically)
  callDuration: 8000,      // 8 seconds call duration (now handled automatically)
  abandonmentRate: 0.15    // 15% of calls abandoned (reduced since we have auto-routing)
};

class CallCenterSimulator {
  constructor() {
    this.activeCalls = new Map();
    this.availableAgents = [...DEMO_CONFIG.agents];
    this.callCount = 0;
  }

  async makeRequest(endpoint, method = 'GET', body = null) {
    return new Promise((resolve, reject) => {
      const url = new URL(endpoint, API_BASE);
      const options = {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: method,
        headers: {
          'Content-Type': 'application/json'
        }
      };

      const client = url.protocol === 'https:' ? https : http;
      
      const req = client.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            resolve(result);
          } catch (error) {
            console.error(`❌ Failed to parse response: ${data}`);
            resolve(null);
          }
        });
      });

      req.on('error', (error) => {
        console.error(`❌ Request failed: ${endpoint}`, error.message);
        resolve(null);
      });

      if (body) {
        req.write(JSON.stringify(body));
      }
      
      req.end();
    });
  }

  generateCallerNumber() {
    // Generate Senegalese phone numbers
    const prefixes = ['77', '78', '76', '70'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const number1 = Math.floor(100 + Math.random() * 900);
    const number2 = Math.floor(10 + Math.random() * 90);
    const number3 = Math.floor(10 + Math.random() * 90);
    
    return `+221 ${prefix} ${number1} ${number2} ${number3}`;
  }

  getRandomQueue() {
    return DEMO_CONFIG.queues[Math.floor(Math.random() * DEMO_CONFIG.queues.length)];
  }

  getRandomAgent() {
    if (this.availableAgents.length === 0) {
      return DEMO_CONFIG.agents[Math.floor(Math.random() * DEMO_CONFIG.agents.length)];
    }
    
    const agentIndex = Math.floor(Math.random() * this.availableAgents.length);
    return this.availableAgents.splice(agentIndex, 1)[0];
  }

  releaseAgent(agentExtension) {
    if (!this.availableAgents.includes(agentExtension)) {
      this.availableAgents.push(agentExtension);
    }
  }

  async simulateIncomingCall() {
    this.callCount++;
    const callerNumber = this.generateCallerNumber();
    const queue = this.getRandomQueue();
    
    console.log(`📞 [${this.callCount}] Appel entrant: ${callerNumber} → ${queue}`);
    
    const result = await this.makeRequest('/api/simulate-call', 'POST', {
      queue,
      callerNumber
    });

    if (result && result.success) {
      const callId = result.callId;
      this.activeCalls.set(callId, {
        callerNumber,
        queue,
        startTime: Date.now(),
        status: 'queued'
      });

      // Note: Calls are now automatically routed by the server
      // We only simulate abandonment for calls that might not get answered
      const willAbandon = Math.random() < DEMO_CONFIG.abandonmentRate;
      
      if (willAbandon) {
        // Abandon after random delay (10-30 seconds) - longer since auto-routing is faster
        const abandonDelay = 10000 + Math.random() * 20000;
        setTimeout(() => this.simulateAbandon(callId), abandonDelay);
      }
    }
  }

  async simulateAnswer(callId) {
    const call = this.activeCalls.get(callId);
    if (!call || call.status !== 'queued') return;

    const agentExtension = this.getRandomAgent();
    console.log(`👤 Agent ${agentExtension} answering call ${callId}`);

    const result = await this.makeRequest('/api/simulate-answer', 'POST', {
      callId,
      agentExtension
    });

    if (result && result.success) {
      call.status = 'active';
      call.agentExtension = agentExtension;
      call.answeredAt = Date.now();

      // Complete call after duration
      setTimeout(() => this.simulateComplete(callId), DEMO_CONFIG.callDuration);
    }
  }

  async simulateComplete(callId) {
    const call = this.activeCalls.get(callId);
    if (!call || call.status !== 'active') return;

    const duration = Math.round((Date.now() - call.answeredAt) / 1000);
    console.log(`✅ Call ${callId} completed after ${duration}s (Agent ${call.agentExtension})`);

    const result = await this.makeRequest('/api/simulate-hangup', 'POST', {
      callId
    });

    if (result && result.success) {
      this.releaseAgent(call.agentExtension);
      this.activeCalls.delete(callId);
    }
  }

  async simulateAbandon(callId) {
    const call = this.activeCalls.get(callId);
    if (!call || call.status !== 'queued') return;

    const waitTime = Math.round((Date.now() - call.startTime) / 1000);
    console.log(`❌ Appel ${callId} abandonné après ${waitTime}s d'attente`);

    const result = await this.makeRequest('/api/simulate-hangup', 'POST', {
      callId
    });

    if (result && result.success) {
      this.activeCalls.delete(callId);
    }
  }

  async checkServerHealth() {
    console.log('🔍 Checking server health...');
    const health = await this.makeRequest('/api/health');
    
    if (health) {
      console.log(`✅ Server is ${health.status} (AMI: ${health.amiConnected ? 'Connected' : 'Simulation Mode'})`);
      return true;
    } else {
      console.log('❌ Server is not responding');
      return false;
    }
  }

  async resetSimulation() {
    console.log('🔄 Resetting simulation data...');
    const result = await this.makeRequest('/api/reset-simulation', 'POST');
    
    if (result && result.success) {
      console.log('✅ Simulation reset complete');
    } else {
      console.log('⚠️  Reset may have failed, continuing anyway...');
    }
  }

  async runDemo() {
    console.log('🎬 Démarrage de la Simulation du Centre d\'Appels Sénégalais');
    console.log('=========================================================');
    console.log(`📊 Configuration:`);
    console.log(`   • Total des appels: ${DEMO_CONFIG.totalCalls}`);
    console.log(`   • Files d'attente: ${DEMO_CONFIG.queues.join(', ')}`);
    console.log(`   • Agents: ${DEMO_CONFIG.agents.join(', ')}`);
    console.log(`   • Taux d'abandon: ${(DEMO_CONFIG.abandonmentRate * 100)}%`);
    console.log('=========================================================');

    // Check server health
    const serverOk = await this.checkServerHealth();
    if (!serverOk) {
      console.log('❌ Impossible de se connecter au serveur. Assurez-vous qu\'il fonctionne sur le port 3001');
      process.exit(1);
    }

    // Reset previous simulation
    await this.resetSimulation();
    
    console.log('🚀 Démarrage de la simulation d\'appels...');
    console.log('');

    // Generate calls with intervals
    for (let i = 0; i < DEMO_CONFIG.totalCalls; i++) {
      await this.simulateIncomingCall();
      
      if (i < DEMO_CONFIG.totalCalls - 1) {
        await this.sleep(DEMO_CONFIG.callInterval);
      }
    }

    console.log('');
    console.log('📞 Tous les appels ont été initiés. Attente de la finalisation...');
    console.log('💡 Les appels sont maintenant automatiquement routés vers les agents disponibles');
    
    // Wait for all calls to complete (max 60 seconds since calls auto-complete)
    const maxWait = 60000;
    const startWait = Date.now();
    
    while (this.activeCalls.size > 0 && (Date.now() - startWait) < maxWait) {
      await this.sleep(2000);
      console.log(`⏳ Appels actifs: ${this.activeCalls.size}`);
    }

    console.log('');
    console.log('🎉 Simulation terminée avec succès!');
    console.log('=========================================================');
    console.log('📊 Consultez le tableau de bord: http://localhost:5173');
    console.log('🔧 API disponible sur: http://localhost:3001');
    console.log('');
    console.log('💡 Vous pouvez relancer ce script à tout moment pour générer plus de données de démonstration');
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Handle command line arguments
const args = process.argv.slice(2);
const command = args[0];

async function main() {
  const simulator = new CallCenterSimulator();

  switch (command) {
    case 'reset':
      await simulator.resetSimulation();
      break;
    case 'health':
      await simulator.checkServerHealth();
      break;
    case 'quick':
      // Quick demo with fewer calls
      DEMO_CONFIG.totalCalls = 3;
      DEMO_CONFIG.callInterval = 1000;
      await simulator.runDemo();
      break;
    default:
      await simulator.runDemo();
  }
}

// Run the simulation
await main().catch(error => {
  console.error('❌ Simulation failed:', error);
  process.exit(1);
});

//module.exports = CallCenterSimulator;