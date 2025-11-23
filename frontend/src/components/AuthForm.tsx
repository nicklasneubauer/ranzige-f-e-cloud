import React, { useState } from 'react';
import { login as apiLogin, register as apiRegister } from '../api';
import { useAuth } from '../AuthContext';

const AuthForm: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const response = await apiLogin(username, password);
        login(response.data.token, response.data.user);
      } else {
        const response = await apiRegister(username, email, password);
        login(response.data.token, response.data.user);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Ein Fehler ist aufgetreten');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="card">
        <h2>{isLogin ? 'Anmelden' : 'Registrieren'}</h2>

        {error && <div className="message error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Benutzername</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="Dein Benutzername"
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label>E-Mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="deine@email.de"
              />
            </div>
          )}

          <div className="form-group">
            <label>Passwort</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Mindestens 6 Zeichen"
              minLength={6}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Laden...' : (isLogin ? 'Anmelden' : 'Registrieren')}
          </button>
        </form>

        <div className="auth-toggle">
          {isLogin ? (
            <p>
              Noch kein Konto?{' '}
              <button onClick={() => setIsLogin(false)}>Jetzt registrieren</button>
            </p>
          ) : (
            <p>
              Bereits registriert?{' '}
              <button onClick={() => setIsLogin(true)}>Anmelden</button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthForm;
