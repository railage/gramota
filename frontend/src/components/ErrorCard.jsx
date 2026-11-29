// Карточка интерактивной ошибки: кнопки принятия правки, отклонения и добавления слова в словарь
import React from 'react';

// Компонент карточки одной ошибки
export default function ErrorCard({ error, onAccept, onDismiss, onAddToDict }) {
  return (
    <div className={`error-card-widget ${error.cls || 'type-typo'}`}>
      <div className="error-card-header">
        <span>{error.type}</span>
        <span>Позиция {error.pos}</span>
      </div>
      <div className="error-card-text">
        <span className="tag-wrong">{error.wrong}</span> → <span className="tag-fix">{error.fix}</span>
      </div>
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
