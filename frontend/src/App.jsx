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
import { getDictionaryApi, addWordApi, removeWordApi } from './services/api';

// главная функция компонента App
export default function App() {
  // переменная состояния личного словаря исключений пользователя
  const [dictionary, setDictionary] = useState(DEFAULT_DICTIONARY);
  // переменная состояния связи с базой данных SQLite
  const [isDbConnected, setIsDbConnected] = useState(false);
  // переменная текущего текста для проверки (передается из истории или вводится вручную)
  const [activeText, setActiveText] = useState('Студент пришол на лекцыю вовремя, но забыл дома свою тетрать.');

  // хук загрузки личного словаря из базы данных SQLite при монтировании компонента
  useEffect(() => {
    async function fetchDict() {
      try {
        const words = await getDictionaryApi(1);
        if (words && words.length > 0) {
          setDictionary(words);
        }
        setIsDbConnected(true);
      } catch (e) {
        setIsDbConnected(false);
      }
    }
    fetchDict();
  }, []);

  // функция добавления слова в словарь (обновляет стейт React и пишет в SQLite)
  async function addWord(word) {
    const clean = word.trim();
    if (!clean || dictionary.includes(clean)) return;

    // Сначала оптимистично обновляем стейт React
    setDictionary(prev => [...prev, clean]);

    // Затем синхронизируем с SQLite
    try {
      await addWordApi(clean, 'термин', 1);
      setIsDbConnected(true);
    } catch (e) {
      // Работаем локально, если сервер недоступен
    }
  }

  // функция удаления слова из словаря (удаляет из стейта и из SQLite)
  async function removeWord(word) {
    setDictionary(prev => prev.filter(w => w !== word));
    try {
      await removeWordApi(word, 1);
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
