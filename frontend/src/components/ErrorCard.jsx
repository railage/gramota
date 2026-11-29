// Карточка интерактивной ошибки: кнопки принятия правки, выбора альтернатив и добавления в словарь
import React from 'react';

// Компонент карточки одной ошибки
export default function ErrorCard({ error, onAccept, onDismiss, onAddToDict, onSelectSuggestion }) {
  const suggestions = error.suggestions || [error.fix];

  return (
    <div className={`error-card-widget ${error.cls || 'type-typo'}`}>
      <div className="error-card-header">
        <span>{error.type}</span>
        <span>Позиция {error.pos}</span>
      </div>

      <div className="error-card-text">
        <span className="tag-wrong">{error.wrong}</span> → <span className="tag-fix">{error.fix}</span>
      </div>

      {/* Интерактивные варианты замен, если их больше одного */}
      {suggestions.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '14px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Варианты:</span>
          {suggestions.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => onSelectSuggestion && onSelectSuggestion(error, s)}
              style={{
                background: s === error.fix ? 'rgba(74, 222, 128, 0.25)' : 'rgba(255, 255, 255, 0.08)',
                border: s === error.fix ? '1px solid #86efac' : '1px solid rgba(255, 255, 255, 0.2)',
                color: s === error.fix ? '#bbf7d0' : '#e2e8f0',
                borderRadius: '6px',
                padding: '2px 8px',
                fontSize: '12px',
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'all 0.15s ease'
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '8px' }}>
        <button className="btn btn-sm btn-accept" onClick={() => onAccept(error)}>
          Принять
        </button>
        <button className="btn btn-sm btn-ios-ghost" onClick={() => onDismiss(error)}>
          Оставить
        </button>
        <button 
          className="btn btn-sm btn-ios-ghost" 
          style={{ marginLeft: 'auto' }} 
          onClick={() => onAddToDict(error)}
        >
          + В словарь
        </button>
      </div>
    </div>
  );
}
