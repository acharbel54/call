import { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import AgentProfile from './components/AgentProfile';

interface Agent {
  id: string;
  name: string;
  email: string;
  extension: string;
  role: string;
  department: string;
  phone: string;
  status: string;
  hire_date: string;
  last_login: string;
  active_calls: number;
  calls_today: number;
  avg_talk_time_today: number;
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'dashboard' | 'profile'>('dashboard');
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    // Check for existing authentication
    const savedToken = localStorage.getItem('auth_token');
    const savedAgent = localStorage.getItem('agent_info');

    if (savedToken && savedAgent) {
      try {
        const agentData = JSON.parse(savedAgent);
        setToken(savedToken);
        setAgent(agentData);
        setIsAuthenticated(true);
        
        // Verify token is still valid
        verifyToken(savedToken);
      } catch (error) {
        console.error('Error parsing saved agent data:', error);
        handleLogout();
      }
    }
    
    setLoading(false);
  }, []);

  const verifyToken = async (tokenToVerify: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/me`, {
        headers: {
          'Authorization': `Bearer ${tokenToVerify}`
        }
      });

      if (!response.ok) {
        handleLogout();
      } else {
        const data = await response.json();
        if (data.success) {
          setAgent(data.agent);
          localStorage.setItem('agent_info', JSON.stringify(data.agent));
        }
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      handleLogout();
    }
  };

  const handleLogin = (newToken: string, agentData: Agent) => {
    setToken(newToken);
    setAgent(agentData);
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      } catch (error) {
        console.error('Logout error:', error);
      }
    }

    localStorage.removeItem('auth_token');
    localStorage.removeItem('agent_info');
    setToken(null);
    setAgent(null);
    setIsAuthenticated(false);
    setCurrentView('dashboard');
  };

  const handleStatusChange = (status: string, reason?: string) => {
    if (agent) {
      setAgent({
        ...agent,
        status,
        pause_reason: reason
      });
    }
  };

  // Theme classes for full viewport coverage
  const themeClasses = darkMode 
    ? "min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"
    : "min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50";

  if (loading) {
    return (
      <div className={`${themeClasses} flex items-center justify-center`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className={`${darkMode ? 'text-white' : 'text-slate-900'}`}>Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} darkMode={darkMode} />;
  }

  return (
    <div className={themeClasses}>
      {/* Navigation */}
      <nav className={`${darkMode ? 'bg-slate-800/95 border-slate-700/50' : 'bg-white/95 border-slate-200/50'} border-b backdrop-blur-md sticky top-0 z-50 shadow-lg`}>
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between h-20">
            {/* Left Section - Logo & Navigation */}
            <div className="flex items-center gap-8">
              {/* Logo/Brand */}
              <div className="flex items-center gap-3">
                <div className="relative navbar-logo">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white status-pulse"></div>
                </div>
                <div>
                  <h1 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    Centre d'Appels
                  </h1>
                  <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Sénégal
                  </p>
                </div>
              </div>
              
              {/* Navigation Tabs */}
              <div className={`flex items-center gap-1 p-1 rounded-xl ${darkMode ? 'bg-slate-700/50' : 'bg-slate-100/50'}`}>
                <button
                  onClick={() => setCurrentView('dashboard')}
                  className={`nav-button relative flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all duration-300 ${
                    currentView === 'dashboard'
                      ? `${darkMode ? 'text-white bg-slate-600/70' : 'text-slate-900 bg-white/70'} shadow-lg font-bold transform scale-105`
                      : darkMode
                      ? 'text-slate-300 hover:text-white hover:bg-slate-600/50'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={currentView === 'dashboard' ? 2.5 : 2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Tableau de Bord
                  {/* Active indicator - underline */}
                  {currentView === 'dashboard' && (
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-blue-500 rounded-full active-tab-underline"></div>
                  )}
                  {/* Active indicator - top accent */}
                  {currentView === 'dashboard' && (
                    <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-12 h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent rounded-full active-tab-accent"></div>
                  )}
                  {/* Active indicator - left border */}
                  {currentView === 'dashboard' && (
                    <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-0.5 h-6 bg-blue-500 rounded-full active-tab-underline"></div>
                  )}
                  {/* Active indicator - side glow */}
                  {currentView === 'dashboard' && (
                    <div className="absolute inset-0 rounded-lg border border-blue-500/30 active-tab-glow"></div>
                  )}
                </button>
                
                <button
                  onClick={() => setCurrentView('profile')}
                  className={`nav-button relative flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all duration-300 ${
                    currentView === 'profile'
                      ? `${darkMode ? 'text-white bg-slate-600/70' : 'text-slate-900 bg-white/70'} shadow-lg font-bold transform scale-105`
                      : darkMode
                      ? 'text-slate-300 hover:text-white hover:bg-slate-600/50'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={currentView === 'profile' ? 2.5 : 2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Mon Profil
                  {/* Active indicator - underline */}
                  {currentView === 'profile' && (
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-blue-500 rounded-full active-tab-underline"></div>
                  )}
                  {/* Active indicator - top accent */}
                  {currentView === 'profile' && (
                    <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-12 h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent rounded-full active-tab-accent"></div>
                  )}
                  {/* Active indicator - left border */}
                  {currentView === 'profile' && (
                    <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-0.5 h-6 bg-blue-500 rounded-full active-tab-underline"></div>
                  )}
                  {/* Active indicator - side glow */}
                  {currentView === 'profile' && (
                    <div className="absolute inset-0 rounded-lg border border-blue-500/30 active-tab-glow"></div>
                  )}
                </button>
              </div>
            </div>

            {/* Right Section - User Info & Status */}
            <div className="flex items-center gap-4">
              {/* Agent Status Indicator */}
              <div className={`flex items-center gap-3 px-4 py-2 rounded-xl ${darkMode ? 'bg-slate-700/50' : 'bg-slate-100/50'}`}>
                <div className="relative">
                  <div className={`w-3 h-3 rounded-full ${
                    agent?.status === 'available' ? 'bg-green-500' :
                    agent?.status === 'busy' ? 'bg-blue-500' :
                    agent?.status === 'paused' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                  <div className={`absolute inset-0 w-3 h-3 rounded-full animate-ping ${
                    agent?.status === 'available' ? 'bg-green-500' :
                    agent?.status === 'busy' ? 'bg-blue-500' :
                    agent?.status === 'paused' ? 'bg-yellow-500' : 'bg-red-500'
                  } opacity-75`}></div>
                </div>
                <span className={`text-sm font-medium ${
                  agent?.status === 'available' ? 'text-green-600' :
                  agent?.status === 'busy' ? 'text-blue-600' :
                  agent?.status === 'paused' ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {agent?.status === 'available' ? 'Disponible' :
                   agent?.status === 'busy' ? 'Occupé' :
                   agent?.status === 'paused' ? 'En pause' : 'Indisponible'}
                </span>
              </div>

              {/* User Profile */}
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    {agent?.name}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      agent?.role === 'admin' 
                        ? 'bg-purple-100 text-purple-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {agent?.role === 'admin' ? 'Admin' : 'Agent'}
                    </span>
                    <span className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Ext. {agent?.extension}
                    </span>
                  </div>
                </div>
                
                {/* Avatar */}
                <div className="relative">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-white ${
                    agent?.role === 'admin' ? 'bg-gradient-to-br from-purple-500 to-purple-600' : 'bg-gradient-to-br from-blue-500 to-blue-600'
                  } shadow-lg`}>
                    {agent?.name?.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </div>
                  <div className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 ${
                    darkMode ? 'border-slate-800' : 'border-white'
                  } ${
                    agent?.status === 'available' ? 'bg-green-500' :
                    agent?.status === 'busy' ? 'bg-blue-500' :
                    agent?.status === 'paused' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                </div>
              </div>

              {/* Department Badge */}
              <div className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                agent?.department === 'Sales' ? 'bg-green-100 text-green-800' :
                agent?.department === 'Support' ? 'bg-blue-100 text-blue-800' :
                agent?.department === 'Accounting' ? 'bg-purple-100 text-purple-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {agent?.department}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content - No additional background, inherits from root */}
      <main className="flex-1">
        {currentView === 'dashboard' ? (
          <Dashboard 
            token={token} 
            agent={agent} 
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />
        ) : (
          <AgentProfile
            agent={agent!}
            token={token!}
            darkMode={darkMode}
            onLogout={handleLogout}
            onStatusChange={handleStatusChange}
          />
        )}
      </main>
    </div>
  );
}

export default App;
