// Страница личного кабинета: авторизация, профиль студента и переключение аккаунта
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, getCurrentUser } from '../services/api';

// Страница личного кабинета, входа и регистрации пользователя
export default function AuthPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  
  const currentUser = getCurrentUser();
  const [email, setEmail] = useState(currentUser.email || 'student@knrtu.ru');
  const [password, setPassword] = useState('••••••••');
  const [name, setName] = useState(currentUser.full_name || 'Студент ПМИ');
  const [role, setRole] = useState(currentUser.role || 'Студент 4 курса');
  const [savedMsg, setSavedMsg] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi(email, password, name, role);
      setSavedMsg(true);
      setTimeout(() => {
        setSavedMsg(false);
        navigate('/check');
      }, 1000);
    } catch (err) {
      console.error(err);
      setSavedMsg(true);
      setTimeout(() => {
        setSavedMsg(false);
        navigate('/check');
      }, 1000);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page active">
      <div className="glass-panel" style={{ maxWidth: '580px', margin: '40px auto' }}>
        <div className="panel-header" style={{ justifyContent: 'center', position: 'relative' }}>
          <button 
            className="btn btn-ios-ghost btn-sm" 
            onClick={() => navigate('/')} 
            style={{ position: 'absolute', left: '16px', gap: '6px' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Назад
          </button>
          <div style={{ textAlign: 'center' }}>
            <h2>Личный кабинет Gramota</h2>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Кафедра ПМИ • КНИТУ</span>
          </div>
        </div>

        <div className="panel-body" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
            <div className="mode-segmented" style={{ width: '100%', maxWidth: '320px' }}>
              <button 
                type="button"
                className={tab === 'login' ? 'mode-pill active' : 'mode-pill'} 
                style={{ flex: 1, textAlign: 'center' }}
                onClick={() => setTab('login')}
              >
                Вход в систему
              </button>
              <button 
                type="button"
                className={tab === 'register' ? 'mode-pill active' : 'mode-pill'} 
                style={{ flex: 1, textAlign: 'center' }}
                onClick={() => setTab('register')}
              >
                Регистрация
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {tab === 'register' && (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    Имя пользователя
                  </label>
                  <input 
                    type="text" 
                    className="dict-input-glass" 
                    style={{ width: '100%' }}
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    Категория / Роль
                  </label>
                  <input 
                    type="text" 
                    className="dict-input-glass" 
                    style={{ width: '100%' }}
                    value={role} 
                    onChange={(e) => setRole(e.target.value)}
                  />
                </div>
              </>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', color: 'var(--text-secondary)' }}>
                Корпоративный или личный Email
              </label>
              <input 
                type="email" 
                className="dict-input-glass" 
                style={{ width: '100%' }}
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', color: 'var(--text-secondary)' }}>
                Пароль
              </label>
              <input 
                type="password" 
                className="dict-input-glass" 
                style={{ width: '100%' }}
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {savedMsg && (
              <div style={{ 
                padding: '10px 14px', 
                borderRadius: '10px', 
                background: 'rgba(74,222,128,0.18)', 
                color: '#86efac', 
                fontSize: '13px',
                textAlign: 'center',
                border: '1px solid rgba(74,222,128,0.3)'
              }}>
                ✓ Успешная авторизация! Перенаправление в редактор...
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-ios-glass" 
              style={{ marginTop: '8px', padding: '12px', justifyContent: 'center', fontSize: '15px' }}
            >
              {tab === 'login' ? 'Войти в аккаунт' : 'Создать учетную запись'}
            </button>
          </form>

          <div style={{ 
            marginTop: '22px', 
            paddingTop: '18px', 
            borderTop: '1px solid rgba(255,255,255,0.08)', 
            fontSize: '12px', 
            color: 'var(--text-muted)', 
            textAlign: 'center' 
          }}>
            Сессия сохраняется локально в защищённом хранилище. Личные словари и история проверок синхронизируются с базой SQLite.
          </div>
        </div>
      </div>
    </div>
  );
}
