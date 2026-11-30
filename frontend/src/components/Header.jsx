// Компонент шапки сайта: навигация по маршрутам, логотип и выпадающее меню кабинета
import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getCurrentUser, logoutUser } from '../services/api';

// Компонент шапки сайта: навигация, логотип и личный кабинет
export default function Header() {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(getCurrentUser());
  const navigate = useNavigate();

  // Отслеживание изменений авторизации и закрытие меню
  useEffect(() => {
    function handleAuthChange() {
      setUser(getCurrentUser());
    }
    window.addEventListener('gramota_auth_change', handleAuthChange);

    function handleClickOutside(e) {
      if (!e.target.closest('.user-profile-badge') && !e.target.closest('.user-dropdown-menu')) {
        setUserMenuOpen(false);
      }
      if (!e.target.closest('.mobile-menu-toggle') && !e.target.closest('.mobile-nav-drawer')) {
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => {
      window.removeEventListener('gramota_auth_change', handleAuthChange);
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  return (
    <header>
      <div className="header-container">
        {/* Логотип сервиса Gramota */}
        <NavLink to="/" className="custom-logo" onClick={() => setMobileMenuOpen(false)}>
          <div className="logo-widget">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 20L8.5 18.5L19 8L15 4L4.5 14.5L4 20Z" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round"/>
              <path d="M13.5 5.5L17.5 9.5" stroke="rgba(255,255,255,0.6)" strokeWidth="1.4"/>
              <path d="M9 20H20" stroke="#bae6fd" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="logo-caption">
            <span className="logo-title">Gramota</span>
          </div>
        </NavLink>

        {/* Десктопное навигационное меню */}
        <nav className="desktop-nav">
          <ul>
            <li><NavLink to="/" className={({isActive}) => isActive ? 'nav-btn active' : 'nav-btn'} end>Главная</NavLink></li>
            <li><NavLink to="/check" className={({isActive}) => isActive ? 'nav-btn active' : 'nav-btn'}>Проверка текста</NavLink></li>
            <li><NavLink to="/history" className={({isActive}) => isActive ? 'nav-btn active' : 'nav-btn'}>История</NavLink></li>
            <li><NavLink to="/dictionary" className={({isActive}) => isActive ? 'nav-btn active' : 'nav-btn'}>Словарь</NavLink></li>
            <li><NavLink to="/about" className={({isActive}) => isActive ? 'nav-btn active' : 'nav-btn'}>Алгоритмы</NavLink></li>
          </ul>
        </nav>

        {/* Правый блок: кнопка быстрого перехода в редактор и бейдж кабинета */}
        <div className="header-actions">
          <button className="btn btn-ios-glass header-editor-btn" onClick={() => navigate('/check')}>
            Открыть редактор
          </button>

          <div 
            className="user-profile-badge" 
            onClick={(e) => { e.stopPropagation(); setUserMenuOpen(!userMenuOpen); setMobileMenuOpen(false); }}
            title="Личный кабинет"
          >
            <div className="user-avatar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <span className="user-role-label">Кабинет</span>
          </div>

          {/* Кнопка-гамбургер для мобильных экранов */}
          <button 
            className="mobile-menu-toggle" 
            onClick={(e) => { e.stopPropagation(); setMobileMenuOpen(!mobileMenuOpen); setUserMenuOpen(false); }}
            aria-label="Навигация"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round">
              {mobileMenuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>

          {/* Выпадающее меню профиля */}
          {userMenuOpen && (
            <div className="user-dropdown-menu">
              <div className="user-info-row">
                <span className="user-name">{user.full_name || 'Студент'}</span>
                <span className="user-sub">{user.email} • {user.role || 'КНИТУ'}</span>
              </div>
              <button className="dropdown-link-btn" onClick={() => { navigate('/auth'); setUserMenuOpen(false); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                Сменить аккаунт / Профиль
              </button>
              <button className="dropdown-link-btn" onClick={() => { navigate('/dictionary'); setUserMenuOpen(false); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                </svg>
                Личный словарь
              </button>
              <button className="dropdown-link-btn" onClick={() => { navigate('/history'); setUserMenuOpen(false); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                Журнал проверок
              </button>
              <button className="dropdown-link-btn" onClick={() => { logoutUser(); setUserMenuOpen(false); navigate('/auth'); }} style={{ color: '#fda4af' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fda4af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                Выйти из аккаунта
              </button>
            </div>
          )}
        </div>

        {/* Мобильная выпадающая шторка навигации */}
        {mobileMenuOpen && (
          <div className="mobile-nav-drawer">
            <NavLink to="/" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Главная</NavLink>
            <NavLink to="/check" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Проверка текста</NavLink>
            <NavLink to="/history" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>История</NavLink>
            <NavLink to="/dictionary" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Словарь</NavLink>
            <NavLink to="/about" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Алгоритмы</NavLink>
            <button 
              className="btn btn-ios-glass" 
              style={{ width: '100%', marginTop: '8px' }} 
              onClick={() => { navigate('/check'); setMobileMenuOpen(false); }}
            >
              Открыть редактор
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
