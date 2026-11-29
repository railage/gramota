// Клиентский слой для сетевых запросов к FastAPI бэкенду (проверка текста, история, словарь)

// переменная базового адреса нашего бэкенда на FastAPI
const API_BASE_URL = 'http://127.0.0.1:8000';

// функция отправки текста на проверку в FastAPI бэкенд
export async function checkTextApi(text, mode = 'fast', whitelist = [], userId = 1) {
  // переменная сетевого ответа сервера
  const response = await fetch(`${API_BASE_URL}/api/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      mode,
      whitelist,
      user_id: userId
    })
  });

  if (!response.ok) {
    throw new Error(`Ошибка сервера: ${response.status}`);
  }

  return await response.json();
}

// функция запроса списка сохраненных проверок из SQLite
export async function getHistoryApi(userId = 1) {
  const response = await fetch(`${API_BASE_URL}/api/history?user_id=${userId}`);
  if (!response.ok) throw new Error('Не удалось получить историю');
  const data = await response.json();
  return data.history || [];
}

// функция запроса на удаление всех записей истории в SQLite
export async function clearHistoryApi(userId = 1) {
  const response = await fetch(`${API_BASE_URL}/api/history?user_id=${userId}`, {
    method: 'DELETE'
  });
  if (!response.ok) throw new Error('Не удалось очистить историю');
  return await response.json();
}

// функция загрузки персонального словаря исключений из SQLite
export async function getDictionaryApi(userId = 1) {
  const response = await fetch(`${API_BASE_URL}/api/dictionary?user_id=${userId}`);
  if (!response.ok) throw new Error('Не удалось получить словарь');
  const data = await response.json();
  return data.words || [];
}

// функция отправки нового слова в словарь пользователя в SQLite
export async function addWordApi(word, category = 'термин', userId = 1) {
  const response = await fetch(`${API_BASE_URL}/api/dictionary/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word, category, user_id: userId })
  });
  if (!response.ok) throw new Error('Не удалось добавить слово');
  return await response.json();
}

// функция отправки запроса на удаление слова из словаря в SQLite
export async function removeWordApi(word, userId = 1) {
  const response = await fetch(`${API_BASE_URL}/api/dictionary/remove`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word, user_id: userId })
  });
  if (!response.ok) throw new Error('Не удалось удалить слово');
  return await response.json();
}

// функция проверки соединения и доступности бэкенда
export async function checkHealthApi() {
  const response = await fetch(`${API_BASE_URL}/api/health`);
  if (!response.ok) {
    throw new Error('Бэкенд недоступен');
  }
  return await response.json();
}

// функция получения текущего активного пользователя из памяти браузера
export function getCurrentUser() {
  try {
    const data = localStorage.getItem('gramota_user');
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {}
  return {
    id: 1,
    email: 'student@knrtu.ru',
    full_name: 'Студент ПМИ',
    role: 'Студент 4 курса'
  };
}

// функция сохранения активного пользователя и оповещения компонентов
export function setCurrentUser(user) {
  localStorage.setItem('gramota_user', JSON.stringify(user));
  window.dispatchEvent(new Event('gramota_auth_change'));
}

// функция выхода из текущего аккаунта
export function logoutUser() {
  localStorage.removeItem('gramota_user');
  window.dispatchEvent(new Event('gramota_auth_change'));
}

// функция авторизации или регистрации пользователя (онлайн + офлайн фолбэк)
export async function authApi(email, password = '', name = '', role = 'student') {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, role })
    });
    if (response.ok) {
      const data = await response.json();
      if (data.user) {
        setCurrentUser(data.user);
        return data.user;
      }
    }
  } catch (e) {
    console.warn('Сервер бэкенда недоступен, выполняем локальный вход:', e);
  }

  // Офлайн-фолбэк (для Vercel): детерминированный ID на основе email
  let hashId = 1;
  if (email && email.toLowerCase() !== 'student@knrtu.ru') {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = (hash << 5) - hash + email.charCodeAt(i);
      hash |= 0;
    }
    hashId = Math.abs(hash % 9000) + 2;
  }
  const fallbackUser = {
    id: hashId,
    email: email.toLowerCase(),
    full_name: name || email.split('@')[0],
    role: role || 'Студент'
  };
  setCurrentUser(fallbackUser);
  return fallbackUser;
}
