// Главная страница сервиса Gramota: презентационный hero-блок и интерактивные карточки модулей
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const navigate = useNavigate();
  // Состояние переключения демо-примера: принято исправление или нет
  const [fixed, setFixed] = useState(false);

  return (
    <div className="page active">
      {/* Главный блок Hero с живым интерактивным превью справа */}
      <div className="hero-verba-card">
        <div className="hero-verba-layout">
          {/* Левая колонка: заголовок, краткое описание в 3 строки и кнопки действий */}
          <div className="hero-verba-left">
            <h1 className="hero-verba-title">
              Автоматическая коррекция русскоязычных текстов
            </h1>

            <p className="hero-verba-desc">
              Специализированная веб-система для пословного обнаружения опечаток и орфографических нарушений с подтверждением каждого исправления.
            </p>

            <div className="hero-verba-actions">
              <button className="btn btn-verba-primary" onClick={() => navigate('/check')}>
                Открыть редактор
              </button>
              <button className="btn btn-verba-secondary" onClick={() => navigate('/about')}>
                Справка по алгоритмам
              </button>
            </div>
          </div>

          {/* Правая колонка: живое интерактивное окно примера, заполняющее пустоту */}
          <div className="hero-verba-demo-card">
            <div className="demo-card-header">
              <span>Пример верификации текста</span>
              <span style={{ color: fixed ? '#86efac' : '#fda4af' }}>
                {fixed ? 'Исправлено 1/1' : 'Найдена опечатка'}
              </span>
            </div>

            <div className="demo-sample-box">
              Студент{' '}
              {fixed ? (
                <strong style={{ color: '#86efac', textDecoration: 'none' }}>пришёл</strong>
              ) : (
                <span style={{ borderBottom: '2px wavy #fda4af', paddingBottom: '2px' }}>пришол</span>
              )}{' '}
              на лекцию вовремя без опоздания.
            </div>

            <div className="demo-fix-row">
              <span style={{ fontSize: '13px' }}>
                {fixed ? (
                  <span style={{ color: '#bbf7d0' }}>Правка успешно принята!</span>
                ) : (
                  <>
                    Замена: <strong>пришол</strong> → <strong style={{ color: '#86efac' }}>пришёл</strong>
                  </>
                )}
              </span>
              <button
                className="btn-fix-action"
                onClick={() => setFixed(!fixed)}
              >
                {fixed ? 'Сбросить' : 'Принять'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3 карточки модулей снизу в ряд (MODULE 01, MODULE 02, MODULE 03) */}
      <div className="verba-modules-grid">
        <div className="verba-module-card">
          <div className="module-top-row">
            <span className="module-tag">MODULE 01</span>
          </div>

          <div className="custom-schematic-box">
            <svg width="260" height="76" viewBox="0 0 260 76" fill="none">
              <path d="M40 20L75 20L110 20" stroke="#7dd3fc" strokeWidth="1.5" strokeDasharray="3 3"/>
              <circle cx="40" cy="20" r="4" fill="#38bdf8"/>
              <circle cx="110" cy="20" r="4" fill="#38bdf8"/>
              <text x="75" y="14" fill="#94a3b8" fontFamily="TenorSans, sans-serif" fontSize="11" textAnchor="middle">d = 1</text>
              <rect x="25" y="34" width="86" height="24" rx="7" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)"/>
              <text x="68" y="50" fill="#fda4af" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">пришол</text>
              <path d="M122 46L138 46" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round"/>
              <rect x="148" y="32" width="90" height="26" rx="8" fill="rgba(74,222,128,0.15)" stroke="rgba(134,239,172,0.45)"/>
              <text x="193" y="49" fill="#bbf7d0" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">пришёл</text>
            </svg>
          </div>

          <h3 className="module-title">Расстояние Левенштейна</h3>
          <p className="module-desc">
            Быстрое обнаружение пропусков и замен букв методом динамического программирования по частотному словарю.
          </p>
        </div>

        <div className="verba-module-card">
          <div className="module-top-row">
            <span className="module-tag">MODULE 02</span>
          </div>

          <div className="custom-schematic-box">
            <svg width="260" height="76" viewBox="0 0 260 76" fill="none">
              <rect x="22" y="24" width="56" height="24" rx="7" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)"/>
              <text x="50" y="40" fill="#cbd5e1" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">на</text>
              <rect x="88" y="22" width="82" height="28" rx="8" fill="rgba(125,211,252,0.18)" stroke="#7dd3fc"/>
              <text x="129" y="40" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">лекцию</text>
              <rect x="180" y="24" width="60" height="24" rx="7" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)"/>
              <text x="210" y="40" fill="#cbd5e1" fontFamily="TenorSans, sans-serif" fontSize="12" textAnchor="middle">вовремя</text>
            </svg>
          </div>

          <h3 className="module-title">N-граммный контекст</h3>
          <p className="module-desc">
            Оценка вероятности употребления лексем с учетом соседних слов (2-граммы и 3-граммы)
            для поиска семантических опечаток.
          </p>
        </div>

        <div className="verba-module-card">
          <div className="module-top-row">
            <span className="module-tag">MODULE 03</span>
          </div>

          <div className="custom-schematic-box">
            <svg width="260" height="76" viewBox="0 0 260 76" fill="none">
              <rect x="30" y="16" width="86" height="22" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)"/>
              <text x="73" y="31" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="11" textAnchor="middle">Опечатка</text>
              <rect x="136" y="16" width="86" height="22" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)"/>
              <text x="179" y="31" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="11" textAnchor="middle">Словарь</text>
              <rect x="55" y="44" width="146" height="22" rx="10" fill="rgba(74,222,128,0.16)" stroke="rgba(134,239,172,0.5)"/>
              <text x="128" y="59" fill="#ffffff" fontFamily="TenorSans, sans-serif" fontSize="11" textAnchor="middle">Исключение: КНИТУ</text>
            </svg>
          </div>

          <h3 className="module-title">Интерактивный контроль</h3>
          <p className="module-desc">
            Автор лично одобряет или отклоняет каждое исправление. Исходный текст никогда не
            искажается автоматически.
          </p>
        </div>
      </div>
    </div>
  );
}
