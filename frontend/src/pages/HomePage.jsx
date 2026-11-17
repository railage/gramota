import React from 'react';
import { useNavigate } from 'react-router-dom';

// Главная страница сервиса Gramota
export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="page active">
      {/* Главный промо-блок */}
      <div className="hero-glass-widget">
        <div className="hero-badge">Кафедра ПМИ • КНИТУ • Курсовой проект</div>
        <h1>
          <span className="hero-accent-letter">И</span>нтеллектуальная коррекция русскоязычных текстов
        </h1>
        <p className="hero-subtext">
          Локальный сервис для авторов академических работ, исключающий утечку данных в облачные платформы и предотвращающий ложные срабатывания алгоритмов детекции ИИ.
        </p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <button className="btn btn-ios-glass" onClick={() => navigate('/check')}>
            Перейти к проверке
          </button>
          <button className="btn btn-ios-ghost" onClick={() => navigate('/about')}>
            Принцип работы
          </button>
        </div>
      </div>

      {/* Три карточки ключевых преимуществ */}
      <div className="features-glass-grid">
        <div className="apple-glass-widget">
          <div className="custom-schematic-box">
            <svg width="260" height="82" viewBox="0 0 260 82" fill="none">
              <path d="M40 24L75 24L110 24" stroke="#7dd3fc" strokeWidth="1.5" strokeDasharray="3 3"/>
              <circle cx="40" cy="24" r="5" fill="#38bdf8"/>
              <circle cx="110" cy="24" r="5" fill="#38bdf8"/>
              <text x="75" y="16" fill="#94a3b8" fontFamily="TenorSans, sans-serif" fontSize="11" textAnchor="middle">d = 1</text>
              <rect x="25" y="38" width="90" height="26" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)"/>
              <text x="70" y="55" fill="#fda4af" fontFamily="TenorSans, sans-serif" fontSize="13" textAnchor="middle">пришол</text>
              <path d="M125 51L140 51" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round"/>
              <rect x="150" y="36" width="95" height="28" rx="9" fill="rgba(74,222,128,0.15)" stroke="rgba(134,239,172,0.45)"/>
              <text x="197" y="54" fill="#bbf7d0" fontFamily="TenorSans, sans-serif" fontSize="13" textAnchor="middle">пришёл</text>
            </svg>
          </div>
          <div className="feature-content">
            <h3>Алгоритм Вагнера-Фишера</h3>
            <p>Вычисление расстояния Левенштейна по морфологическому словарю с отбором кандидатов за O(M*N).</p>
          </div>
        </div>

        <div className="apple-glass-widget">
          <div className="custom-schematic-box">
            <svg width="260" height="82" viewBox="0 0 260 82" fill="none">
              <rect x="20" y="28" width="60" height="26" rx="8" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)"/>
              <text x="50" y="45" fill="#cbd5e1" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">на</text>
              <rect x="90" y="26" width="80" height="30" rx="9" fill="rgba(125,211,252,0.18)" stroke="#7dd3fc"/>
              <text x="130" y="46" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">лекцию</text>
              <rect x="180" y="28" width="65" height="26" rx="8" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)"/>
              <text x="212" y="45" fill="#cbd5e1" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">вовремя</text>
            </svg>
          </div>
          <div className="feature-content">
            <h3>Два режима проверки</h3>
            <p>Классический быстрый проход по словарю 56k лексем и точный синтаксический анализ контекста.</p>
          </div>
        </div>

        <div className="apple-glass-widget">
          <div className="custom-schematic-box">
            <svg width="260" height="82" viewBox="0 0 260 82" fill="none">
              <rect x="30" y="20" width="90" height="24" rx="8" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)"/>
              <text x="75" y="36" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">Опечатка</text>
              <rect x="140" y="20" width="90" height="24" rx="8" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)"/>
              <text x="185" y="36" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">Словарь</text>
              <rect x="55" y="50" width="150" height="24" rx="12" fill="rgba(74,222,128,0.16)" stroke="rgba(134,239,172,0.5)"/>
              <text x="130" y="66" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">Исключение: КНИТУ</text>
            </svg>
          </div>
          <div className="feature-content">
            <h3>Контроль без автозамены</h3>
            <p>Хирургическое принятие правок по клику и мгновенное пополнение личного словаря исключений.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
