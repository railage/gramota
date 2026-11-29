// Страница журнала истории проверок текстов с возможностью повторной загрузки фрагмента в редактор
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistoryApi, clearHistoryApi } from '../services/api';

// Страница журнала истории проверок (синхронизирована с SQLite)
export default function HistoryPage({ onSelectText }) {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);

  // Загружаем историю из базы данных SQLite при открытии страницы
  async function loadHistory() {
    setLoading(true);
    try {
      const data = await getHistoryApi(1);
      setRecords(data);
      setIsDbConnected(true);
    } catch (e) {
      // Фолбэк на дефолтную моковую историю, если сервер выключен
      setIsDbConnected(false);
      setRecords([
        { 
          id: 1, 
          date: '16.11.2026, 11:15', 
          text: 'Студент пришол на лекцыю вовремя, но забыл дома свою тетрать.', 
          words: 9, 
          errors_count: 3 
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  // Очистка истории
  async function handleClear() {
    try {
      await clearHistoryApi(1);
      setRecords([]);
    } catch (e) {
      setRecords([]);
    }
  }

  return (
    <div className="page active">
      <div className="glass-panel">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <h2>История проверок</h2>
            <span style={{ 
              fontSize: '12px', 
              padding: '2px 8px', 
              borderRadius: '12px', 
              background: isDbConnected ? 'rgba(74,222,128,0.15)' : 'rgba(255,255,255,0.08)',
              color: isDbConnected ? '#86efac' : 'var(--text-muted)',
              border: isDbConnected ? '1px solid rgba(74,222,128,0.3)' : '1px solid rgba(255,255,255,0.1)'
            }}>
              {isDbConnected ? '● SQLite gramota.db' : '○ Локальный кэш'}
            </span>
          </div>
          <button className="btn btn-ios-ghost btn-sm" onClick={handleClear} disabled={records.length === 0}>
            Очистить историю
          </button>
        </div>
        <table className="table-glass">
          <thead>
            <tr>
              <th style={{ width: '190px' }}>Дата и время</th>
              <th>Фрагмент текста</th>
              <th style={{ width: '110px' }}>Объем</th>
              <th style={{ width: '130px' }}>Результат</th>
              <th style={{ width: '110px' }}>Действие</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>
                  Загрузка истории из базы данных...
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>
                  История проверок пуста. Проверьте любой текст в редакторе!
                </td>
              </tr>
            ) : (
              records.map(r => (
                <tr key={r.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--text-muted)' }}>
                    {r.date}
                  </td>
                  <td>{r.text}</td>
                  <td>{r.words} слов</td>
                  <td>
                    <span style={{ color: (r.errors_count > 0) ? '#fecdd3' : '#bbf7d0' }}>
                      {r.errors_count > 0 ? `${r.errors_count} ошибок` : '0 ошибок'}
                    </span>
                  </td>
                  <td>
                    <button 
                      className="btn btn-ios-ghost btn-sm" 
                      onClick={() => { onSelectText(r.text); navigate('/check'); }}
                    >
                      Открыть
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
