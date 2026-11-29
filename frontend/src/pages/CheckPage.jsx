// Страница редактора текста: двусторонний ввод, пословный анализ, карточки правок и пакетное исправление
import React, { useState, useEffect } from 'react';
import ErrorCard from '../components/ErrorCard';
import { checkTextApi, getCurrentUser } from '../services/api';
import { INITIAL_RULES } from '../constants/rules';

// главная функция страницы проверки текста
export default function CheckPage({ dictionary, addToDictionary, activeText, setActiveText }) {
  // переменная состояния введенного пользователем текста
  const [text, setText] = useState(activeText || 'Студент пришол на лекцыю вовремя, но забыл дома свою тетрать.');

  // хук синхронизации активного текста при передаче из истории
  useEffect(() => {
    if (activeText) {
      setText(activeText);
    }
  }, [activeText]);

  // переменная режима работы: fast (Вагнер-Фишер) или exact (LLM)
  const [mode, setMode] = useState('fast');
  // переменная списка найденных ошибок
  const [errors, setErrors] = useState([]);
  // переменная состояния копирования текста в буфер обмена
  const [copied, setCopied] = useState(false);
  // переменная состояния индикатора загрузки
  const [loading, setLoading] = useState(false);
  // переменная статуса активности бэкенда FastAPI
  const [backendActive, setBackendActive] = useState(false);

  // функция запуска проверки текста через API бэкенда или локальный движок
  async function runCheck(currentText) {
    if (!currentText.trim()) {
      setErrors([]);
      return;
    }

    setLoading(true);
    const user = getCurrentUser();
    try {
      // 1. Делаем реальный сетевой запрос к бэкенду FastAPI с ID активного пользователя
      const data = await checkTextApi(currentText, mode, dictionary, user.id);
      setBackendActive(true);

      // переменная адаптированного массива ошибок для отображения в карточках
      const mapped = (data.errors || []).map(err => ({
        wrong: err.word,
        fix: err.replacement,
        suggestions: err.suggestions || [err.replacement],
        type: err.type === 'spelling' ? 'Опечатка (Вагнер-Фишер)' : err.type,
        cls: 'type-typo',
        pos: `${err.start}–${err.end}`,
        message: err.message
      }));
      setErrors(mapped);
    } catch (e) {
      // 2. Если бэкенд не запущен, тихо переключаемся на локальные правила
      setBackendActive(false);
      const list = [];
      INITIAL_RULES.forEach(rule => {
        if (dictionary.some(w => w.toLowerCase() === rule.wrong.toLowerCase())) return;
        const idx = currentText.toLowerCase().indexOf(rule.wrong.toLowerCase());
        if (idx !== -1) {
          list.push({ ...rule, pos: `${idx}–${idx + rule.wrong.length}` });
        }
      });
      setErrors(list);

      // Сохраняем сессию в изолированную историю пользователя
      try {
        const key = `gramota_history_${user.id}`;
        const prev = JSON.parse(localStorage.getItem(key) || '[]');
        const newRecord = {
          id: Date.now(),
          date: new Date().toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }),
          text: currentText,
          words: currentText.trim().split(/\s+/).length,
          errors_count: list.length
        };
        localStorage.setItem(key, JSON.stringify([newRecord, ...prev.slice(0, 49)]));
      } catch (err) {}
    } finally {
      setLoading(false);
    }
  }

  // хук автозапуска проверки текста при изменении словаря исключений или режима
  useEffect(() => {
    runCheck(text);
  }, [dictionary, mode]);

  // функция выбора альтернативного варианта замены из списка кандидатов
  function handleSelectSuggestion(rule, newFix) {
    setErrors(errors.map(e => e.wrong === rule.wrong ? { ...e, fix: newFix } : e));
  }

  // функция принятия отдельного исправления с точечной заменой в тексте
  function handleAccept(rule) {
    const next = text.replace(new RegExp(rule.wrong, 'gi'), rule.fix);
    setText(next);
    setErrors(errors.filter(e => e.wrong !== rule.wrong));
  }

  // функция отклонения правки (оставить слово как написал пользователь)
  function handleDismiss(rule) {
    setErrors(errors.filter(e => e.wrong !== rule.wrong));
  }

  // функция добавления незнакомого слова в личный словарь исключений
  function handleAddDict(rule) {
    addToDictionary(rule.wrong);
    setErrors(errors.filter(e => e.wrong !== rule.wrong));
  }

  // функция исправления всех найденных ошибок в тексте одним кликом
  function handleFixAll() {
    let next = text;
    errors.forEach(rule => {
      next = next.replace(new RegExp(rule.wrong, 'gi'), rule.fix);
    });
    setText(next);
    setErrors([]);
  }

  // функция копирования исправленного текста в буфер обмена
  function copyText() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  // переменная подсчета количества слов в тексте
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="page active">
      <div className="editor-layout">
        {/* Левая панель: ввод текста */}
        <div className="glass-panel">
          <div className="panel-header">
            <h2>Исходный текст</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div className="mode-segmented">
                <button 
                  className={mode === 'fast' ? 'mode-pill active' : 'mode-pill'} 
                  onClick={() => setMode('fast')}
                >
                  Быстрый
                </button>
                <button 
                  className={mode === 'exact' ? 'mode-pill active' : 'mode-pill'} 
                  onClick={() => setMode('exact')}
                >
                  Точный (LLM)
                </button>
              </div>
              <button className="btn btn-ios-ghost btn-sm" onClick={copyText}>
                {copied ? 'Скопировано ✓' : 'Копировать'}
              </button>
              <button 
                className="btn btn-ios-ghost btn-sm" 
                onClick={() => { setText(''); setErrors([]); }}
              >
                Очистить
              </button>
            </div>
          </div>
          <div className="panel-body">
            <textarea 
              className="textarea-glass"
              maxLength={10000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Вставьте или напечатайте текст для проверки..."
            />
            <div className="editor-footer-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span>Символов: {text.length} / 10 000 • Слов: {wordCount}</span>
                <span style={{ 
                  fontSize: '12px', 
                  padding: '2px 8px', 
                  borderRadius: '12px', 
                  background: backendActive ? 'rgba(74,222,128,0.15)' : 'rgba(255,255,255,0.08)',
                  color: backendActive ? '#86efac' : 'var(--text-muted)',
                  border: backendActive ? '1px solid rgba(74,222,128,0.3)' : '1px solid rgba(255,255,255,0.1)'
                }}>
                  {backendActive ? '● FastAPI REST API подключен' : '○ Локальный движок'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="btn btn-ios-ghost" 
                  onClick={handleFixAll} 
                  disabled={errors.length === 0 || loading}
                >
                  Исправить всё
                </button>
                <button 
                  className="btn btn-ios-glass" 
                  onClick={() => runCheck(text)} 
                  disabled={loading}
                >
                  {loading ? 'Анализ...' : 'Проверить текст'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Правая панель: стек карточек ошибок */}
        <div className="glass-panel">
          <div className="panel-header">
            <h2>Найденные ошибки ({errors.length})</h2>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {mode === 'fast' ? 'Алгоритм Вагнера-Фишера' : 'Точный синтаксический анализ'}
            </span>
          </div>
          <div className="panel-body">
            <div className="errors-stack">
              {loading ? (
                <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Выполняется морфологический анализ текста...
                </div>
              ) : errors.length === 0 ? (
                <div style={{ padding: '20px', color: 'var(--text-secondary)' }}>
                  Ошибок не обнаружено или все правки приняты.
                </div>
              ) : (
                errors.map(err => (
                  <ErrorCard 
                    key={err.wrong + err.pos}
                    error={err}
                    onAccept={handleAccept}
                    onDismiss={handleDismiss}
                    onAddToDict={handleAddDict}
                    onSelectSuggestion={handleSelectSuggestion}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
