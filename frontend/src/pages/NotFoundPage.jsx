// Страница ошибки 404 (Not Found): перенаправление на главную страницу при некорректном URL
import React from 'react';
import { useNavigate } from 'react-router-dom';

// Страница обработки ошибки 404 (Не найдено)
export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="page active" style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div className="glass-panel" style={{ maxWidth: '480px', margin: '0 auto', padding: '40px' }}>
        <h1 style={{ 
          fontSize: '64px', 
          margin: '0 0 10px', 
          background: 'linear-gradient(135deg, #7dd3fc, #bae6fd)', 
          WebkitBackgroundClip: 'text', 
          WebkitTextFillColor: 'transparent' 
        }}>
          404
        </h1>
        <h2 style={{ fontSize: '20px', marginBottom: '12px' }}>Страница не найдена</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
          Запрошенный адрес отсутствует или был перемещён.
        </p>
        <button className="btn btn-ios-glass" onClick={() => navigate('/')} style={{ margin: '0 auto' }}>
          Вернуться на главную
        </button>
      </div>
    </div>
  );
}
