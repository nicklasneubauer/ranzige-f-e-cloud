import React, { useState } from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import AuthForm from './components/AuthForm';
import Calendar from './components/Calendar';
import ExtraPhotos from './components/ExtraPhotos';
import UserManagement from './components/UserManagement';

type Tab = 'calendar' | 'extras' | 'settings';

const MainApp: React.FC = () => {
  const { user, logout, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('calendar');

  if (isLoading) {
    return (
      <div className="loading" style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        <div className="spinner"></div>
        <p style={{ marginTop: '15px' }}>Ranzige Fuß Cloud wird geladen...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <header className="header">
          <div className="header-content">
            <h1>🦶 Ranzige Fuß Cloud</h1>
          </div>
        </header>
        <AuthForm />
      </div>
    );
  }

  return (
    <div>
      <header className="header">
        <div className="header-content">
          <h1>🦶 Ranzige Fuß Cloud</h1>
          <nav className="header-nav">
            <span>Hallo, {user.username}!</span>
            <button onClick={logout}>Abmelden</button>
          </nav>
        </div>
      </header>

      <div className="container">
        <div className="tabs">
          <button
            className={`tab ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => setActiveTab('calendar')}
          >
            📅 Kalender
          </button>
          <button
            className={`tab ${activeTab === 'extras' ? 'active' : ''}`}
            onClick={() => setActiveTab('extras')}
          >
            📸 Extra Fotos
          </button>
          <button
            className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            ⚙️ Einstellungen
          </button>
        </div>

        {activeTab === 'calendar' && <Calendar />}
        {activeTab === 'extras' && <ExtraPhotos />}
        {activeTab === 'settings' && <UserManagement />}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
};

export default App;
