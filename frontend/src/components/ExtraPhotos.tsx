import React, { useState, useEffect, useRef } from 'react';
import { getExtraPhotos, uploadExtraPhoto, updateExtraPhotoDescription, deleteExtraPhoto } from '../api';

interface Photo {
  id: number;
  filename: string;
  original_name: string;
  description: string | null;
  uploader_name: string;
  uploaded_at: string;
}

const ExtraPhotos: React.FC = () => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDescription, setEditDescription] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPhotos = async () => {
    try {
      const response = await getExtraPhotos();
      setPhotos(response.data);
    } catch {
      setMessage({ type: 'error', text: 'Fehler beim Laden der Fotos' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPhotos();
  }, []);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setMessage(null);

    try {
      await uploadExtraPhoto(file, newDescription);
      setMessage({ type: 'success', text: 'Foto erfolgreich hochgeladen!' });
      setNewDescription('');
      await loadPhotos();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Upload fehlgeschlagen' });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Foto wirklich löschen?')) return;

    try {
      await deleteExtraPhoto(id);
      setMessage({ type: 'success', text: 'Foto gelöscht!' });
      await loadPhotos();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Löschen fehlgeschlagen' });
    }
  };

  const handleEditDescription = async (id: number) => {
    try {
      await updateExtraPhotoDescription(id, editDescription);
      setEditingId(null);
      await loadPhotos();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Aktualisierung fehlgeschlagen' });
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Lade Fotos...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: '20px' }}>
        <h3 style={{ marginBottom: '15px' }}>Neues Extra-Foto hochladen</h3>

        <div className="form-group">
          <label>Beschreibung (optional)</label>
          <input
            type="text"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="z.B. Besonders ranziger Fuß vom Stammtisch"
          />
        </div>

        <input
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          ref={fileInputRef}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
            e.target.value = '';
          }}
        />

        <div
          className="upload-area"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add('dragover');
          }}
          onDragLeave={(e) => {
            e.currentTarget.classList.remove('dragover');
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove('dragover');
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              handleUpload(file);
            }
          }}
        >
          {uploading ? (
            <div className="spinner"></div>
          ) : (
            <>
              <p style={{ fontSize: '2rem', marginBottom: '10px' }}>🦶</p>
              <p>Klicken oder Bild hierher ziehen</p>
            </>
          )}
        </div>
      </div>

      {message && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <h3 style={{ marginBottom: '15px' }}>Extra Fußbilder ({photos.length})</h3>

      {photos.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-light)' }}>
          <p style={{ fontSize: '3rem', marginBottom: '10px' }}>🦶</p>
          <p>Noch keine Extra-Fotos vorhanden.</p>
          <p>Sei der Erste und lade ein ranziges Fußbild hoch!</p>
        </div>
      ) : (
        <div className="extras-grid">
          {photos.map((photo) => (
            <div key={photo.id} className="extra-card">
              <img
                src={`/uploads/extras/${photo.filename}`}
                alt={photo.description || 'Extra Fußbild'}
              />
              <div className="extra-card-content">
                {editingId === photo.id ? (
                  <div>
                    <input
                      type="text"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      style={{ marginBottom: '5px' }}
                    />
                    <div className="extra-card-actions">
                      <button
                        className="btn btn-primary"
                        onClick={() => handleEditDescription(photo.id)}
                      >
                        Speichern
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => setEditingId(null)}
                      >
                        Abbrechen
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p>{photo.description || 'Keine Beschreibung'}</p>
                    <p style={{ fontSize: '0.75rem' }}>Von: {photo.uploader_name}</p>
                    <div className="extra-card-actions">
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          setEditingId(photo.id);
                          setEditDescription(photo.description || '');
                        }}
                      >
                        Bearbeiten
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDelete(photo.id)}
                      >
                        Löschen
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExtraPhotos;
