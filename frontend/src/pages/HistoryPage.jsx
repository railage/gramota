// Страница журнала истории проверок текстов с возможностью повторной загрузки фрагмента в редактор
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistoryApi, clearHistoryApi, getCurrentUser } from '../services/api';

// главная функция страницы истории проверок
export default function HistoryPage({ onSelectText }) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  // переменная списка сохраненных записей истории проверок
  const [records, setRecords] = useState([]);
  // переменная статуса загрузки истории
  const [loading, setLoading] = useState(true);
  // переменная индикатора синхронизации с базой SQLite
  const [isDbConnected, setIsDbConnected] = useState(false);

  // функция загрузки истории проверок из базы SQLite через API
  async function loadHistory(user = currentUser) {
    setLoading(true);
    try {
      const data = await getHistoryApi(user.id);
      setRecords(data);
      setIsDbConnected(true);
    } catch (e) {
      setIsDbConnected(false);
      try {
        const local = localStorage.getItem(`gramota_history_${user.id}`);
        if (local) {
          setRecords(JSON.parse(local));
          return;
        }
      } catch (err) {}

      // Для дефолтного аккаунта студента показываем демо-историю, для остальных — чистый список
      if (user.id === 1) {
        setRecords([
          { 
            id: 1, 
            date: '16.11.2026, 11:15', 
            text: 'Студент пришол на лекцыю вовремя, но забыл дома свою тетрать.', 
            words: 9, 
            errors_count: 3 
          }
        ]);
      } else {
        setRecords([]);
      }
    } finally {
      setLoading(false);
    }
  }

  // хук первичной загрузки истории при монтировании и смене аккаунта
  useEffect(() => {
    loadHistory(currentUser);

    function onAuthChange() {
      const updated = getCurrentUser();
      setCurrentUser(updated);
      loadHistory(updated);
    }

    window.addEventListener('gramota_auth_change', onAuthChange);
    return () => window.removeEventListener('gramota_auth_change', onAuthChange);
  }, []);

  // функция очистки всей сохраненной истории проверок
  async function handleClear() {
    try {
      await clearHistoryApi(currentUser.id);
      localStorage.removeItem(`gramota_history_${currentUser.id}`);
      setRecords([]);
    } catch (e) {
      localStorage.removeItem(`gramota_history_${currentUser.id}`);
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
                    {r.errors_count > 0 ? (
                      <span style={{ color: '#fda4af', fontWeight: 500 }}>
                        {r.errors_count} {r.errors_count === 1 ? 'ошибка' : 'ошибок'}
                      </span>
                    ) : (
                      <span style={{ color: '#86efac', fontWeight: 500 }}>
                        Без ошибок ✓
                      </span>
                    )}
                  </td>
                  <td>
                    <button 
                      className="btn btn-sm btn-ios-glass" 
                      onClick={() => {
                        if (onSelectText) onSelectText(r.text);
                        navigate('/check');
                      }}
                      title="Загрузить фрагмент в редактор для повторной проверки"
                    >
                      В редактор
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
