// Базовые моковые правила для офлайн-режима проверки
export const INITIAL_RULES = [
  { wrong: 'пришол', fix: 'пришёл', type: 'Опечатка', cls: 'type-typo' },
  { wrong: 'лекцыю', fix: 'лекцию', type: 'Орфография (-ция)', cls: '' },
  { wrong: 'тетрать', fix: 'тетрадь', type: 'Парная согласная', cls: 'type-typo' },
  { wrong: 'зделать', fix: 'сделать', type: 'Приставка с-/з-', cls: '' },
  { wrong: 'извените', fix: 'извините', type: 'Орфография', cls: 'type-typo' },
  { wrong: 'вобще', fix: 'вообще', type: 'Опечатка', cls: 'type-typo' }
];

// Базовые слова для личного словаря исключений
export const DEFAULT_DICTIONARY = [
  'КНИТУ', 
  'ПМИ', 
  'FastAPI', 
  'Левенштейн', 
  'N-граммы', 
  'Ollama', 
  'React'
];
