// Страница личного словаря: добавление и удаление терминов-исключений в виде интерактивных чипов
import React, { useState } from 'react';

// главная функция страницы персонального словаря исключений
export default function DictionaryPage({ dictionary, onRemoveWord, onAddWord, isDbConnected }) {
  // переменная текстового поля ввода нового слова
  const [val, setVal] = useState('');

  // функция обработки добавления термина при отправке формы
  function handleSubmit(e) {
    e.preventDefault();
    if (!val.trim()) return;
    onAddWord(val.trim());
    setVal('');
  }

  return (
    <div className="page active">
      <div className="glass-panel">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <h2>Личный словарь исключений</h2>
            <span style={{ 
              fontSize: '12px', 
              padding: '2px 8px', 
              borderRadius: '12px', 
              background: isDbConnected ? 'rgba(74,222,128,0.15)' : 'rgba(255,255,255,0.08)',
              color: isDbConnected ? '#86efac' : 'var(--text-muted)',
              border: isDbConnected ? '1px solid rgba(74,222,128,0.3)' : '1px solid rgba(255,255,255,0.1)'
            }}>
              {isDbConnected ? '● SQLite Синхронизировано' : '○ Локальное состояние'}
            </span>
          </div>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Слова из этого списка не будут помечаться как ошибки
          </span>
        </div>
        <div className="panel-body">
          <form className="dict-form-row" onSubmit={handleSubmit}>
            <input 
              type="text" 
              className="dict-input-glass"
              placeholder="Введите термин, фамилию или аббревиатуру (например: КНИТУ)..."
              value={val}
              onChange={(e) => setVal(e.target.value)}
            />
            <button type="submit" className="btn btn-ios-glass">
              Добавить
            </button>
          </form>

          <div className="chips-flow">
            {dictionary.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', padding: '16px' }}>
                Словарь пуст. Добавьте профессиональные термины или имена собственные!
              </div>
            ) : (
              dictionary.map(word => (
                <span key={word} className="glass-chip-widget">
                  {word} 
                  <button 
                    className="glass-chip-remove" 
                    onClick={() => onRemoveWord(word)}
                    title="Удалить из словаря"
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
