import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Hash password
export async function hashPassword(password) {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

// Verify password
export async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

// Generate JWT token
export function generateToken(agent) {
  return jwt.sign(
    {
      id: agent.id,
      email: agent.email,
      extension: agent.extension,
      role: agent.role,
      department: agent.department
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// Verify JWT token
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Middleware to authenticate requests
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token d\'accès requis' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(403).json({ error: 'Token invalide ou expiré' });
  }

  req.user = decoded;
  next();
}

// Middleware to check if user is admin
export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès administrateur requis' });
  }
  next();
}

// Login function
export async function loginAgent(email, password) {
  try {
    // Get agent from database
    const { data: agent, error } = await supabase
      .from('agents')
      .select('*')
      .eq('email', email)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !agent) {
      return { success: false, error: 'Email ou mot de passe incorrect' };
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, agent.password_hash);
    if (!isValidPassword) {
      return { success: false, error: 'Email ou mot de passe incorrect' };
    }

    // Update last login
    await supabase
      .from('agents')
      .update({ 
        last_login: new Date().toISOString(),
        status: 'available' // Agent becomes available when logging in
      })
      .eq('id', agent.id);

    // Generate token
    const token = generateToken(agent);

    // Store session in database
    const tokenHash = await hashPassword(token);
    await supabase
      .from('user_sessions')
      .insert({
        agent_id: agent.id,
        token_hash: tokenHash,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
      });

    // Return success with token and agent info
    return {
      success: true,
      token,
      agent: {
        id: agent.id,
        name: agent.name,
        email: agent.email,
        extension: agent.extension,
        role: agent.role,
        department: agent.department,
        status: agent.status
      }
    };

  } catch (error) {
    console.error('Erreur lors de la connexion:', error);
    return { success: false, error: 'Erreur interne du serveur' };
  }
}

// Register new agent (admin only)
export async function registerAgent(agentData) {
  try {
    // Hash password
    const hashedPassword = await hashPassword(agentData.password);

    // Generate extension if not provided
    let extension = agentData.extension;
    if (!extension) {
      // Find next available extension
      const { data: existingAgents } = await supabase
        .from('agents')
        .select('extension')
        .order('extension', { ascending: false })
        .limit(1);

      const lastExtension = existingAgents?.[0]?.extension || '100';
      extension = (parseInt(lastExtension) + 1).toString();
    }

    // Insert new agent
    const { data: agent, error } = await supabase
      .from('agents')
      .insert({
        name: agentData.name,
        email: agentData.email,
        extension: extension,
        password_hash: hashedPassword,
        role: agentData.role || 'agent',
        department: agentData.department,
        phone: agentData.phone,
        status: 'unavailable',
        is_active: true
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        return { success: false, error: 'Email ou extension déjà utilisé' };
      }
      throw error;
    }

    return {
      success: true,
      agent: {
        id: agent.id,
        name: agent.name,
        email: agent.email,
        extension: agent.extension,
        role: agent.role,
        department: agent.department
      }
    };

  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    return { success: false, error: 'Erreur interne du serveur' };
  }
}

// Logout function
export async function logoutAgent(token) {
  try {
    const decoded = verifyToken(token);
    if (!decoded) {
      return { success: false, error: 'Token invalide' };
    }

    // Update agent status to unavailable
    await supabase
      .from('agents')
      .update({ status: 'unavailable' })
      .eq('id', decoded.id);

    // Remove session from database
    const tokenHash = await hashPassword(token);
    await supabase
      .from('user_sessions')
      .delete()
      .eq('agent_id', decoded.id)
      .eq('token_hash', tokenHash);

    return { success: true };

  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error);
    return { success: false, error: 'Erreur interne du serveur' };
  }
}

// Get agent profile
export async function getAgentProfile(agentId) {
  try {
    const { data: agent, error } = await supabase
      .from('agent_dashboard')
      .select('*')
      .eq('id', agentId)
      .single();

    if (error || !agent) {
      return { success: false, error: 'Agent non trouvé' };
    }

    return { success: true, agent };

  } catch (error) {
    console.error('Erreur lors de la récupération du profil:', error);
    return { success: false, error: 'Erreur interne du serveur' };
  }
}

// Clean expired sessions (run periodically)
export async function cleanupExpiredSessions() {
  try {
    await supabase.rpc('cleanup_expired_sessions');
    console.log('🧹 Sessions expirées nettoyées');
  } catch (error) {
    console.error('Erreur lors du nettoyage des sessions:', error);
  }
}