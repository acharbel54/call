import { useState } from 'react';
import { Eye, EyeOff, Phone, Lock, User, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLogin: (token: string, agent: any) => void;
  darkMode: boolean;
}

const Login = ({ onLogin, darkMode }: LoginProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

const handleSubmit = async (e: React.FormEvent) => {
e.preventDefault();
setLoading(true);
setError('');

try {
    const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
    const text = await response.text();
    throw new Error(`HTTP ${response.status}: ${text}`);
    }

    const data = await response.json();

    if (data.success) {
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('agent_info', JSON.stringify(data.agent));
    onLogin(data.token, data.agent);
    } else {
    setError(data.error || 'Erreur de connexion');
    }
} catch (err: any) {
    console.error('Login error:', err);
    setError('Erreur de connexion au serveur');
} finally {
    setLoading(false);
}
};


  const demoLogin = (role: 'admin' | 'agent') => {
    const credentials = role === 'admin' 
      ? { email: 'awa.diop@callcenter.sn', password: 'password123' }
      : { email: 'mamadou.ndiaye@callcenter.sn', password: 'password123' };
    
    setEmail(credentials.email);
    setPassword(credentials.password);
  };

  const themeClasses = darkMode 
    ? "min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"
    : "min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50";

  const cardClasses = darkMode
    ? "bg-slate-800/50 backdrop-blur-sm border border-slate-700"
    : "bg-white/80 backdrop-blur-sm border border-slate-200 shadow-xl";

  return (
    <div className={themeClasses}>
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className={`w-full max-w-md ${cardClasses} rounded-2xl p-8`}>
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-blue-600 rounded-full">
                <Phone className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Centre d'Appels
            </h1>
            <p className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Connectez-vous à votre espace agent
            </p>
          </div>

          {/* Demo Buttons */}
          <div className="mb-6 space-y-2">
            <p className={`text-sm text-center ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Connexion rapide (démo):
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => demoLogin('admin')}
                className="flex-1 px-3 py-2 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                Admin (Awa)
              </button>
              <button
                onClick={() => demoLogin('agent')}
                className="flex-1 px-3 py-2 text-xs bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
              >
                Agent (Mamadou)
              </button>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                Email
              </label>
              <div className="relative">
                <User className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 rounded-lg border transition-colors ${
                    darkMode 
                      ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:border-blue-500' 
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                  placeholder="votre.email@callcenter.sn"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                Mot de passe
              </label>
              <div className="relative">
                <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-10 pr-12 py-3 rounded-lg border transition-colors ${
                    darkMode 
                      ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:border-blue-500' 
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                  placeholder="Votre mot de passe"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${darkMode ? 'text-slate-400 hover:text-slate-300' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-500" />
                <span className="text-red-500 text-sm">{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className={`text-xs ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
              Centre d'Appels Sénégalais v1.0
            </p>
            <p className={`text-xs mt-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
              Mot de passe par défaut: <code>password123</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;