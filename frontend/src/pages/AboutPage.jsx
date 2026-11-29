// Страница теоретической справки по используемым алгоритмам (Левенштейн, N-граммы, LLM)
import React from 'react';
import { useNavigate } from 'react-router-dom';

// Страница описания алгоритмов и принципов работы системы
export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="page active">
      <div className="glass-panel">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button 
              className="btn btn-ios-ghost btn-sm" 
              onClick={() => navigate('/')} 
              style={{ gap: '6px' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
              Назад
            </button>
            <h2>Справка по алгоритмам и работе системы</h2>
          </div>
        </div>
        <div className="panel-body">
          <div className="about-cards-grid">
            <div className="about-glass-item">
              <h3>1. Быстрый режим (Левенштейн)</h3>
              <p>Расчёт минимального расстояния редактирования по алгоритму Вагнера-Фишера с быстрым подбором кандидатов по словарю 56k лексем. Отклик составляет менее 10 мс.</p>
            </div>
            <div className="about-glass-item">
              <h3>2. Вероятностный контекст (N-граммы)</h3>
              <p>Оценка вероятности употребления слова в окружении соседних лексем со сглаживанием Кнезера-Нея для отлова контекстных опечаток.</p>
            </div>
            <div className="about-glass-item">
              <h3>3. Точный режим на локальной LLM</h3>
              <p>Анализ сложных синтаксических связей и пунктуации локальной языковой моделью через Ollama без передачи данных в публичные облака.</p>
            </div>
            <div className="about-glass-item">
              <h3>4. Интерактивное управление</h3>
              <p>Поиск ошибок запускается только по нажатию кнопки. Пользователь видит подпись типа ошибки и решает сам, принимать ли замену.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
