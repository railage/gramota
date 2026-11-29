// Корневой компонент приложения: маршрутизация React Router и глобальное состояние словаря
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Импортируем компоненты и страницы из отдельных модулей
import Header from './components/Header';
import HomePage from './pages/HomePage';
import CheckPage from './pages/CheckPage';
import HistoryPage from './pages/HistoryPage';
import DictionaryPage from './pages/DictionaryPage';
import AboutPage from './pages/AboutPage';
import AuthPage from './pages/AuthPage';
import NotFoundPage from './pages/NotFoundPage';

// Импортируем константы и API сервиса
import { DEFAULT_DICTIONARY } from './constants/rules';
import { getDictionaryApi, addWordApi, removeWordApi, getCurrentUser } from './services/api';

// главная функция компонента App
export default function App() {
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  // переменная состояния личного словаря исключений пользователя
  const [dictionary, setDictionary] = useState(DEFAULT_DICTIONARY);
  // переменная состояния связи с базой данных SQLite
  const [isDbConnected, setIsDbConnected] = useState(false);
  // переменная текущего текста для проверки (передается из истории или вводится вручную)
  const [activeText, setActiveText] = useState('Студент пришол на лекцыю вовремя, но забыл дома свою тетрать.');

  // функция загрузки словаря активного пользователя
  async function fetchDict(user) {
    try {
      const words = await getDictionaryApi(user.id);
      if (words && words.length > 0) {
        setDictionary(words);
      } else if (user.id === 1) {
        setDictionary(DEFAULT_DICTIONARY);
      } else {
        setDictionary([]);
      }
      setIsDbConnected(true);
    } catch (e) {
      setIsDbConnected(false);
      try {
        const local = localStorage.getItem(`gramota_dict_${user.id}`);
        if (local) {
          setDictionary(JSON.parse(local));
          return;
        }
      } catch (err) {}
      setDictionary(user.id === 1 ? DEFAULT_DICTIONARY : []);
    }
  }

  // хук загрузки личного словаря при монтировании и при смене пользователя
  useEffect(() => {
    fetchDict(currentUser);

    function onAuthChange() {
      const updated = getCurrentUser();
      setCurrentUser(updated);
      fetchDict(updated);
    }

    window.addEventListener('gramota_auth_change', onAuthChange);
    return () => window.removeEventListener('gramota_auth_change', onAuthChange);
  }, []);

  // функция добавления слова в словарь (обновляет стейт React и пишет в SQLite)
  async function addWord(word) {
    const clean = word.strip ? word.strip() : word.trim();
    if (!clean || dictionary.includes(clean)) return;

    // Сначала оптимистично обновляем стейт React
    const updated = [...dictionary, clean];
    setDictionary(updated);
    try {
      localStorage.setItem(`gramota_dict_${currentUser.id}`, JSON.stringify(updated));
    } catch (e) {}

    // Затем синхронизируем с SQLite
    try {
      await addWordApi(clean, 'термин', currentUser.id);
      setIsDbConnected(true);
    } catch (e) {
      // Работаем локально, если сервер недоступен
    }
  }

  // функция удаления слова из словаря (удаляет из стейта и из SQLite)
  async function removeWord(word) {
    const updated = dictionary.filter(w => w !== word);
    setDictionary(updated);
    try {
      localStorage.setItem(`gramota_dict_${currentUser.id}`, JSON.stringify(updated));
    } catch (e) {}
    try {
      await removeWordApi(word, currentUser.id);
      setIsDbConnected(true);
    } catch (e) {
      // Работаем локально
    }
  }

  return (
    <BrowserRouter>
      {/* Сквозная навигационная шапка */}
      <Header />

      <main>
        {/* Маршрутизация на 6 страниц + страница 404 */}
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route 
            path="/check" 
            element={
              <CheckPage 
                dictionary={dictionary} 
                addToDictionary={addWord} 
                activeText={activeText}
                setActiveText={setActiveText}
              />
            } 
          />
          <Route 
            path="/history" 
            element={<HistoryPage onSelectText={setActiveText} />} 
          />
          <Route 
            path="/dictionary" 
            element={
              <DictionaryPage 
                dictionary={dictionary} 
                onAddWord={addWord} 
                onRemoveWord={removeWord} 
                isDbConnected={isDbConnected}
              />
            } 
          />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
