import React, { useState, useEffect } from 'react';
import { getUsers, deleteUser, updateUserRole, changePassword } from '../api';
import { useAuth } from '../AuthContext';

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  created_at: string;
}

const UserManagement: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  const loadUsers = async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    try {
      const response = await getUsers();
      setUsers(response.data);
    } catch {
      setMessage({ type: 'error', text: 'Fehler beim Laden der Benutzer' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [isAdmin]);

  const handleDeleteUser = async (id: number) => {
    if (!confirm('Benutzer wirklich löschen?')) return;

    try {
      await deleteUser(id);
      setMessage({ type: 'success', text: 'Benutzer gelöscht!' });
      await loadUsers();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Löschen fehlgeschlagen' });
    }
  };

  const handleRoleChange = async (id: number, newRole: string) => {
    try {
      await updateUserRole(id, newRole);
      setMessage({ type: 'success', text: 'Rolle geändert!' });
      await loadUsers();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Änderung fehlgeschlagen' });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwörter stimmen nicht überein!' });
      return;
    }

    try {
      await changePassword(currentPassword, newPassword);
      setMessage({ type: 'success', text: 'Passwort erfolgreich geändert!' });
      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Passwortänderung fehlgeschlagen' });
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Lade Einstellungen...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: '20px' }}>
        <h3 style={{ marginBottom: '15px' }}>Mein Profil</h3>
        <p><strong>Benutzername:</strong> {currentUser?.username}</p>
        <p><strong>E-Mail:</strong> {currentUser?.email}</p>
        <p><strong>Rolle:</strong> {currentUser?.role === 'admin' ? 'Administrator' : 'Benutzer'}</p>

        <button
          className="btn btn-primary"
          style={{ marginTop: '15px' }}
          onClick={() => setShowPasswordModal(true)}
        >
          Passwort ändern
        </button>
      </div>

      {message && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      {isAdmin && (
        <div className="card">
          <h3 style={{ marginBottom: '15px' }}>Benutzerverwaltung (Admin)</h3>

          <table className="users-table">
            <thead>
              <tr>
                <th>Benutzername</th>
                <th>E-Mail</th>
                <th>Rolle</th>
                <th>Registriert</th>
                <th>Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.username}</td>
                  <td>{user.email}</td>
                  <td>
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      disabled={user.id === currentUser?.id}
                    >
                      <option value="user">Benutzer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>{new Date(user.created_at).toLocaleDateString('de-DE')}</td>
                  <td>
                    {user.id !== currentUser?.id && (
                      <button
                        className="btn btn-danger"
                        style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                        onClick={() => handleDeleteUser(user.id)}
                      >
                        Löschen
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Passwort ändern</h3>
            <form onSubmit={handlePasswordChange}>
              <div className="form-group">
                <label>Aktuelles Passwort</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Neues Passwort</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <div className="form-group">
                <label>Passwort bestätigen</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPasswordModal(false)}>
                  Abbrechen
                </button>
                <button type="submit" className="btn btn-primary">
                  Ändern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
