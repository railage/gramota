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

# Черный список ошибочных/диалектных форм, которые иногда попадают в сырые словари
INVALID_WORDS = {
    "сонце", "серце", "чуство", "здраствуй", "празник", 
    "лесница", "извесный", "чесный", "грусный", "радосный", "позний"
}

# Орфографические правила и фонетические соответствия в русском языке
VOICELESS_CONSONANTS = set("кпстфхцчшщ")
VOICED_VOICELESS_PAIRS = {
    ('к', 'г'), ('г', 'к'),
    ('т', 'д'), ('д', 'т'),
    ('п', 'б'), ('б', 'п'),
    ('ф', 'в'), ('в', 'ф'),
    ('ш', 'ж'), ('ж', 'ш'),
    ('с', 'з'), ('з', 'с')
}
VOWEL_CONFUSIONS = {
    ('а', 'о'), ('о', 'а'),
    ('е', 'и'), ('и', 'е'),
    ('я', 'и'), ('и', 'я'),
    ('ы', 'и'), ('и', 'ы')
}
UNPRONOUNCED_RULES = [
    ('нц', 'лнц'),
    ('рц', 'рдц'),
    ('сн', 'стн'),
    ('зн', 'здн'),
    ('ств', 'вств'),
    ('нск', 'нтск'),
    ('сц', 'стц')
]
EQUIV_FIRST_LETTERS = {'з': 'с', 'с': 'з', 'а': 'о', 'о': 'а', 'е': 'и', 'и': 'е'}

def load_dictionary():
    global BASE_DICTIONARY, WORDS_BY_PREFIX, WORDS_BY_LEN, WORD_FREQUENCY
    
    # 1. Загрузка частотности из Национального корпуса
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

    # 2. Загрузка базового морфологического словаря
    if os.path.exists(DICT_PATH):
        with open(DICT_PATH, "r", encoding="utf-8") as f:
            for line in f:
                w = line.strip().lower()
                if w and w not in INVALID_WORDS:
                    w_norm = w.replace("ё", "е")
                    if w_norm not in INVALID_WORDS:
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
            "дома", "свою", "тетрадь", "улица", "улице", "снег", "небольшой",
            "ветер", "светит", "солнце", "дела", "проходят", "университете"
        }
        for w in fallback:
            w_norm = w.replace("ё", "е")
            BASE_DICTIONARY.add(w)
            BASE_DICTIONARY.add(w_norm)
            WORDS_BY_PREFIX[(w_norm[0], len(w_norm))].append(w)
            WORDS_BY_LEN[len(w_norm)].append(w)

load_dictionary()

# Алгоритм Вагнера-Фишера (динамическое программирование с 2 строками O(N) памяти)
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

# Функция ранжирования соответствия кандидата и ошибочного слова
def score_candidate(w1: str, w2: str, freq: int) -> Tuple[int, int, int]:
    dist = wagner_fischer_distance(w1, w2)
    
    # 1. Проверяем непроизносимые согласные (сонце -> солнце, чуство -> чувство)
    for bad_seq, good_seq in UNPRONOUNCED_RULES:
        if bad_seq in w1 and good_seq in w2:
            return (dist, -120, -freq)

    # 2. Одинаковая длина (замена символа):
    if len(w1) == len(w2):
        diffs = [(i, c1, c2) for i, (c1, c2) in enumerate(zip(w1, w2)) if c1 != c2]
        if len(diffs) == 1:
            i, c1, c2 = diffs[0]
            # Парная звонкая/глухая согласная на конце слова или перед глухой (снек -> снег, скаска -> сказка)
            if (c1, c2) in VOICED_VOICELESS_PAIRS:
                if i == len(w1) - 1 or (i + 1 < len(w1) and w1[i + 1] in VOICELESS_CONSONANTS):
                    return (dist, -100, -freq)
            # Безударная гласная (светет -> светит, улеце -> улице, праходят -> проходят)
            if (c1, c2) in VOWEL_CONFUSIONS:
                return (dist, -80, -freq)
            # Ошибка цы -> ци (-ция)
            if c1 == 'ы' and c2 == 'и' and i > 0 and w1[i-1] == 'ц':
                return (dist, -110, -freq)
        return (dist, -30, -freq)

    # 3. Разная длина: штрафуем случайное отсечение буквы до супер-короткого предлога/слова (снек -> сне)
    len_penalty = 60 if (len(w2) < len(w1) and len(w1) <= 5) else 0
    return (dist, len_penalty, -freq)

# Функция поиска подходящих замен для ошибочного слова
def find_correction_candidates(word: str, dictionary: Set[str], max_distance: int = 2, top_k: int = 3) -> List[str]:
    lower_word = word.lower().replace("ё", "е")
    w_len = len(lower_word)
    first_letter = lower_word[0] if lower_word else ""
    
    # Формируем пул кандидатов (по первой букве и фонетически парной первой букве: с/з, а/о, е/и)
    pool = set()
    first_letters = {first_letter}
    if first_letter in EQUIV_FIRST_LETTERS:
        first_letters.add(EQUIV_FIRST_LETTERS[first_letter])

    for fl in first_letters:
        for l in range(max(1, w_len - 1), w_len + 2):
            pool.update(WORDS_BY_PREFIX.get((fl, l), []))

    # Если в целевом пуле мало слов, добираем из пула близких длин
    if len(pool) < 50:
        for l in range(max(1, w_len - 1), w_len + 2):
            pool.update(WORDS_BY_LEN.get(l, [])[:1500])

    candidates = []
    for dict_word in pool:
        w_norm = dict_word.replace("ё", "е")
        dist = wagner_fischer_distance(lower_word, w_norm)
        if dist <= max_distance:
            freq = WORD_FREQUENCY.get(w_norm, 0)
            score = score_candidate(lower_word, w_norm, freq)
            candidates.append((score, dict_word))

    # Сортируем по нашей интеллектуальной шкале (дистанция, орфографический вес, частотность)
    candidates.sort(key=lambda x: x[0])

    results = []
    seen = set()
    for _, cand in candidates:
        cand_norm = cand.lower().replace("ё", "е")
        if cand_norm in seen or cand_norm == lower_word:
            continue
        seen.add(cand_norm)

        # Сохраняем регистр первой буквы
        if word.istitle():
            results.append(cand.capitalize())
        elif word.isupper():
            results.append(cand.upper())
        else:
            results.append(cand)

        if len(results) >= top_k:
            break

    return results

# Главная функция проверки текста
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

        # Если русское слово и его нет в словаре (или оно в черном списке псевдослов) — это ошибка
        if is_cyrillic and (not in_dict or lower_token in INVALID_WORDS):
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
