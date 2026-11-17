"""
levenshtein.py
Здесь реализован алгоритм Вагнера-Фишера для поиска опечаток.
Мы загружаем русский словарь (~56 тыс. слов), разбиваем текст на слова
и, если слова нет в словаре, ищем похожие с минимальным расстоянием Левенштейна.
"""
import os
import re
from collections import defaultdict
from typing import List, Dict, Tuple, Set

# Путь к нашему текстовому словарю в той же папке
DICT_PATH = os.path.join(os.path.dirname(__file__), "russian_words.txt")

# Множество для быстрой проверки наличия слова за O(1)
BASE_DICTIONARY: Set[str] = set()

# Словарь со словами, сгруппированными по длине (чтобы не перебирать весь словарь целиком)
WORDS_BY_LEN: Dict[int, List[str]] = defaultdict(list)

# Функция загрузки словаря из файла в оперативную память при старте
def load_dictionary():
    global BASE_DICTIONARY, WORDS_BY_LEN
    if os.path.exists(DICT_PATH):
        with open(DICT_PATH, "r", encoding="utf-8") as f:
            for line in f:
                w = line.strip().lower()
                if w:
                    BASE_DICTIONARY.add(w)
                    WORDS_BY_LEN[len(w)].append(w)
    else:
        # Запасные базовые слова, если файл случайно не найдется
        fallback = {
            "привет", "здравствуйте", "студент", "кафедра", "книту", "пми",
            "алгоритм", "левенштейн", "вагнер", "фишер", "разработка",
            "молоко", "говорится", "бесплатно", "вкусно", "пьется", "ошибка"
        }
        BASE_DICTIONARY = fallback
        for w in fallback:
            WORDS_BY_LEN[len(w)].append(w)

# Вызываем загрузку один раз при импорте
load_dictionary()

# Классический алгоритм Вагнера-Фишера: считает расстояние между двумя словами
def wagner_fischer_distance(s1: str, s2: str) -> int:
    m, n = len(s1), len(s2)
    # Если первое слово короче, меняем местами для экономии памяти
    if m < n:
        return wagner_fischer_distance(s2, s1)
    if n == 0:
        return m

    # Храним только две строки матрицы (текущую и предыдущую), чтобы не жрать лишнюю память
    previous_row = list(range(n + 1))
    current_row = [0] * (n + 1)

    for i, c1 in enumerate(s1):
        current_row[0] = i + 1
        for j, c2 in enumerate(s2):
            insertions = previous_row[j + 1] + 1
            deletions = current_row[j] + 1
            substitutions = previous_row[j] + (0 if c1 == c2 else 1)
            current_row[j + 1] = min(insertions, deletions, substitutions)
        previous_row, current_row = current_row, previous_row

    return previous_row[n]

# Функция поиска подходящих замен для ошибочного слова
def find_correction_candidates(word: str, dictionary: Set[str], max_distance: int = 2, top_k: int = 3) -> List[str]:
    lower_word = word.lower()
    w_len = len(lower_word)
    candidates: List[Tuple[int, int, str]] = []

    # Берем из словаря только те слова, длина которых отличается максимум на 2 буквы
    pool = []
    for l in range(max(1, w_len - max_distance), w_len + max_distance + 1):
        pool.extend(WORDS_BY_LEN.get(l, []))

    # Перебираем отобранных кандидатов
    for dict_word in pool:
        if abs(len(dict_word) - w_len) > max_distance:
            continue
        
        # Если первая буква совпадает — даем бонус (штраф 0)
        first_letter_diff = 0 if (dict_word and lower_word and dict_word[0] == lower_word[0]) else 1

        dist = wagner_fischer_distance(lower_word, dict_word)
        if dist <= max_distance:
            candidates.append((dist, first_letter_diff, dict_word))
            # Если нашли идеальную замену (разница всего в 1 букву) и уже накопили варианты, останавливаемся
            if dist == 1 and first_letter_diff == 0 and len(candidates) >= 5:
                break

    # Сортируем: сначала те, где меньше правок, потом где совпала первая буква
    candidates.sort(key=lambda x: (x[0], x[1]))
    
    # Формируем итоговый список и сохраняем регистр (если слово было с большой буквы)
    results = []
    seen = set()
    for _, _, cand in candidates:
        if cand in seen or cand == lower_word:
            continue
        seen.add(cand)
        if word.istitle():
            results.append(cand.capitalize())
        elif word.isupper():
            results.append(cand.upper())
        else:
            results.append(cand)
        if len(results) >= top_k:
            break

    return results

# Основная функция проверки всего текста целиком
def check_text_spelling(text: str, user_whitelist: Set[str] = None) -> List[Dict]:
    user_whitelist_set = set(w.lower() for w in (user_whitelist or set()))
    errors = []
    
    # Находим все слова через регулярку
    pattern = re.compile(r'[А-Яа-яЁёA-Za-z0-9_-]+')
    
    for match in pattern.finditer(text):
        token = match.group(0)
        start, end = match.start(), match.end()
        lower_token = token.lower().replace('ё', 'е')

        # Пропускаем цифры и одиночные буквы
        if token.isdigit() or len(token) <= 1:
            continue

        # Если пользователь добавил это слово в личный словарь — пропускаем
        if lower_token in user_whitelist_set or token.lower() in user_whitelist_set:
            continue

        # Проверяем русские слова
        is_cyrillic = bool(re.search(r'[А-Яа-яЁё]', token))
        in_dict = (lower_token in BASE_DICTIONARY) or (token.lower() in BASE_DICTIONARY)

        # Если русское слово и его нет в словаре — это ошибка
        if is_cyrillic and not in_dict:
            # Ищем варианты автозамены
            candidates = find_correction_candidates(token, BASE_DICTIONARY, max_distance=2, top_k=3)
            best_replacement = candidates[0] if candidates else token

            # Добавляем в список найденных ошибок
            errors.append({
                "id": f"err_{start}_{end}",
                "word": token,
                "start": start,
                "end": end,
                "type": "spelling",
                "severity": "error",
                "message": f"Возможная опечатка в слове '{token}'. Рекомендуется исправление.",
                "suggestions": candidates if candidates else [token],
                "replacement": best_replacement,
                "rule": "Алгоритм Вагнера — Фишера O(M*N)"
            })

    return errors
