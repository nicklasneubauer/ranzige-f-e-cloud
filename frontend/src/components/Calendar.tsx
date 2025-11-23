import React, { useState, useEffect, useRef } from 'react';
import { getCalendarImages, uploadCalendarImage, deleteCalendarImage } from '../api';

interface CalendarMonth {
  month: number;
  name: string;
  image: {
    id: number;
    filename: string;
    original_name: string;
    uploader_name: string;
    uploaded_at: string;
  } | null;
}

const Calendar: React.FC = () => {
  const [months, setMonths] = useState<CalendarMonth[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRefs = useRef<{ [key: number]: HTMLInputElement | null }>({});

  const loadCalendar = async () => {
    try {
      const response = await getCalendarImages();
      setMonths(response.data);
    } catch {
      setMessage({ type: 'error', text: 'Fehler beim Laden des Kalenders' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendar();
  }, []);

  const handleFileSelect = async (month: number, file: File) => {
    setUploading(month);
    setMessage(null);

    try {
      await uploadCalendarImage(month, file);
      setMessage({ type: 'success', text: `Bild erfolgreich hochgeladen!` });
      await loadCalendar();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Upload fehlgeschlagen' });
    } finally {
      setUploading(null);
    }
  };

  const handleDelete = async (month: number) => {
    if (!confirm('Bild wirklich löschen?')) return;

    try {
      await deleteCalendarImage(month);
      setMessage({ type: 'success', text: 'Bild gelöscht!' });
      await loadCalendar();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Löschen fehlgeschlagen' });
    }
  };

  const filledCount = months.filter(m => m.image).length;

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Lade Kalender...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: '20px', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '10px' }}>Fußbilder Kalender 2025</h2>
        <p style={{ color: 'var(--text-light)' }}>
          {filledCount} von 12 Monaten belegt
        </p>
        <div style={{
          width: '100%',
          height: '20px',
          background: '#e0e0e0',
          borderRadius: '10px',
          overflow: 'hidden',
          marginTop: '10px'
        }}>
          <div style={{
            width: `${(filledCount / 12) * 100}%`,
            height: '100%',
            background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
            transition: 'width 0.3s'
          }}></div>
        </div>
      </div>

      {message && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <div className="calendar-grid">
        {months.map((monthData) => (
          <div key={monthData.month} className="month-card">
            <div className="month-header">
              {monthData.name}
            </div>

            <div className={`month-image ${!monthData.image ? 'empty' : ''}`}>
              {monthData.image ? (
                <img
                  src={`/uploads/calendar/${monthData.image.filename}`}
                  alt={`Fußbild ${monthData.name}`}
                />
              ) : (
                <div className="month-placeholder">
                  <div className="foot-icon">🦶</div>
                  <p>Noch kein Bild</p>
                </div>
              )}
            </div>

            <div className="month-actions">
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                ref={(el) => { fileInputRefs.current[monthData.month] = el }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect(monthData.month, file);
                  e.target.value = '';
                }}
              />

              <button
                className="btn btn-primary"
                onClick={() => fileInputRefs.current[monthData.month]?.click()}
                disabled={uploading === monthData.month}
              >
                {uploading === monthData.month ? 'Lädt...' : (monthData.image ? 'Ersetzen' : 'Hochladen')}
              </button>

              {monthData.image && (
                <button
                  className="btn btn-danger"
                  onClick={() => handleDelete(monthData.month)}
                >
                  Löschen
                </button>
              )}
            </div>

            {monthData.image && (
              <div style={{ padding: '0 15px 15px', fontSize: '0.8rem', color: 'var(--text-light)' }}>
                Von: {monthData.image.uploader_name}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Calendar;
