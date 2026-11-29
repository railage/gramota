# Алгоритм Вагнера-Фишера (расстояние Левенштейна O(M*N)) и частотный подбор замен
import os
import re
from collections import defaultdict
from typing import List, Dict, Tuple, Set

DICT_PATH = os.path.join(os.path.dirname(__file__), "russian_words.txt")
FREQ_PATH = os.path.join(os.path.dirname(__file__), "word_frequency.tsv")

# Множество для быстрой проверки наличия слова за O(1)
BASE_DICTIONARY: Set[str] = set()

# Словарь со словами, сгруппированными по префиксу (первая буква + длина) для мгновенного поиска
WORDS_BY_PREFIX: Dict[Tuple[str, int], List[str]] = defaultdict(list)
WORDS_BY_LEN: Dict[int, List[str]] = defaultdict(list)

# Частотный словарь: слово -> частота (целое число)
WORD_FREQUENCY: Dict[str, int] = {}

def load_dictionary():
    global BASE_DICTIONARY, WORDS_BY_PREFIX, WORDS_BY_LEN, WORD_FREQUENCY
    
    # Загрузка частотности
    if os.path.exists(FREQ_PATH):
        try:
            with open(FREQ_PATH, "r", encoding="utf-8") as f:
                for line in f:
                    parts = line.strip().split("\t")
                    if len(parts) >= 2:
                        w = parts[0].lower().replace("ё", "е")
                        freq = int(parts[1]) if parts[1].isdigit() else 0
                        if w not in WORD_FREQUENCY or freq > WORD_FREQUENCY[w]:
                            WORD_FREQUENCY[w] = freq
        except Exception as e:
            print("Warning loading freq:", e)

    # Загрузка базового словаря
    if os.path.exists(DICT_PATH):
        with open(DICT_PATH, "r", encoding="utf-8") as f:
            for line in f:
                w = line.strip().lower()
                if w:
                    w_norm = w.replace("ё", "е")
                    BASE_DICTIONARY.add(w)
                    BASE_DICTIONARY.add(w_norm)
                    if len(w) > 0:
                        WORDS_BY_PREFIX[(w_norm[0], len(w_norm))].append(w)
                        WORDS_BY_LEN[len(w_norm)].append(w)
    else:
        fallback = {
            "привет", "здравствуйте", "студент", "кафедра", "книту", "пми",
            "алгоритм", "левенштейн", "вагнер", "фишер", "разработка",
            "молоко", "говорится", "бесплатно", "вкусно", "пьется", "ошибка",
            "пришел", "пришёл", "лекция", "лекцию", "вовремя", "но", "забыл",
            "дома", "свою", "тетрадь"
        }
        for w in fallback:
            w_norm = w.replace("ё", "е")
            BASE_DICTIONARY.add(w)
            BASE_DICTIONARY.add(w_norm)
            WORDS_BY_PREFIX[(w_norm[0], len(w_norm))].append(w)
            WORDS_BY_LEN[len(w_norm)].append(w)

load_dictionary()

# Алгоритм Вагнера-Фишера
def wagner_fischer_distance(s1: str, s2: str) -> int:
    m, n = len(s1), len(s2)
    if m < n:
        return wagner_fischer_distance(s2, s1)
    if n == 0:
        return m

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

# Типичные орфографические пары чередований в русском языке (аканье, звонкие/глухие, безударные гласные)
TYPO_PAIRS = {('а', 'о'), ('о', 'а'), ('е', 'и'), ('и', 'е'), ('с', 'з'), ('з', 'с')}
EQUIV_LETTERS = {'з': 'с', 'с': 'з', 'а': 'о', 'о': 'а', 'е': 'и', 'и': 'е'}

# Функция поиска подходящих замен для ошибочного слова
def find_correction_candidates(word: str, dictionary: Set[str], max_distance: int = 2, top_k: int = 3) -> List[str]:
    lower_word = word.lower().replace("ё", "е")
    w_len = len(lower_word)
    candidates: List[Tuple[int, int, int, int, str]] = []

    # 1. Сначала ищем среди слов с такой же или фонетически близкой первой буквой (с/з, а/о, е/и)
    first_letter = lower_word[0] if lower_word else ""
    first_letters = {first_letter}
    if first_letter in EQUIV_LETTERS:
        first_letters.add(EQUIV_LETTERS[first_letter])

    targeted_pool = []
    if first_letter:
        for fl in first_letters:
            for l in range(max(1, w_len - max_distance), w_len + max_distance + 1):
                targeted_pool.extend(WORDS_BY_PREFIX.get((fl, l), []))

    for dict_word in targeted_pool:
        w_norm = dict_word.replace("ё", "е")
        dist = wagner_fischer_distance(lower_word, w_norm)
        if dist <= max_distance:
            # Бонус за типичную орфографическую ошибку (аканье а/о, безударные е/и, приставки с/з)
            phonetic_bonus = 0
            if len(lower_word) == len(w_norm):
                diffs = [(c1, c2) for c1, c2 in zip(lower_word, w_norm) if c1 != c2]
                if len(diffs) == 1 and diffs[0] in TYPO_PAIRS:
                    phonetic_bonus = 1

            first_diff = 0 if (w_norm and w_norm[0] == first_letter) else 1
            freq_score = WORD_FREQUENCY.get(w_norm, 0)
            candidates.append((dist, -phonetic_bonus, first_diff, -freq_score, dict_word))

    # 2. Если ничего не нашли, берем общий пул близких длин
    if not candidates:
        general_pool = []
        for l in range(max(1, w_len - 1), w_len + 2):
            general_pool.extend(WORDS_BY_LEN.get(l, []))
            if len(general_pool) > 5000:
                break
        for dict_word in general_pool:
            w_norm = dict_word.replace("ё", "е")
            dist = wagner_fischer_distance(lower_word, w_norm)
            if dist <= max_distance:
                phonetic_bonus = 0
                if len(lower_word) == len(w_norm):
                    diffs = [(c1, c2) for c1, c2 in zip(lower_word, w_norm) if c1 != c2]
                    if len(diffs) == 1 and diffs[0] in TYPO_PAIRS:
                        phonetic_bonus = 1

                first_diff = 0 if (w_norm and w_norm[0] == first_letter) else 1
                freq_score = WORD_FREQUENCY.get(w_norm, 0)
                candidates.append((dist, -phonetic_bonus, first_diff, -freq_score, dict_word))

    # Сортируем: 1) расстояние dist, 2) фонетический бонус (-phonetic_bonus), 3) первая буква, 4) частотность
    candidates.sort(key=lambda x: (x[0], x[1], x[2], x[3]))

    results = []
    seen = set()
    for _, _, _, _, cand in candidates:
        cand_norm = cand.lower().replace("ё", "е")
        if cand_norm in seen or cand_norm == lower_word:
            continue
        seen.add(cand_norm)

        # Сохраняем регистр
        if word.istitle():
            results.append(cand.capitalize())
        elif word.isupper():
            results.append(cand.upper())
        else:
            results.append(cand)

        if len(results) >= top_k:
            break

    return results

def check_text_spelling(text: str, user_whitelist: Set[str] = None) -> List[Dict]:
    user_whitelist_set = set(w.lower().replace("ё", "е") for w in (user_whitelist or set()))
    errors = []
    pattern = re.compile(r'[А-Яа-яЁёA-Za-z0-9_-]+')

    for match in pattern.finditer(text):
        token = match.group(0)
        start, end = match.start(), match.end()
        lower_token = token.lower().replace("ё", "е")

        if token.isdigit() or len(token) <= 1:
            continue

        if lower_token in user_whitelist_set or token.lower() in user_whitelist_set:
            continue

        is_cyrillic = bool(re.search(r'[А-Яа-яЁё]', token))
        in_dict = (lower_token in BASE_DICTIONARY) or (token.lower() in BASE_DICTIONARY)

        # Если русское слово и его нет в словаре — это ошибка
        if is_cyrillic and not in_dict:
            candidates = find_correction_candidates(token, BASE_DICTIONARY, max_distance=2, top_k=3)
            best_replacement = candidates[0] if candidates else token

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
