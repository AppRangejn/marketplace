const EXACT: Record<string, string> = {
  'Invalid email or password': 'Невірний email або пароль',
  'User with this email already exists':
    'Користувач з таким email уже зареєстрований',
  'Invalid or expired refresh token': 'Сесія завершилась, увійдіть знову',
  'Refresh token is missing': 'Сесія завершилась, увійдіть знову',
  'Invalid or expired access token': 'Сесія завершилась, увійдіть знову',
  'Product not found': 'Товар не знайдено або його знято з продажу',
  'Product is not in the cart': 'Цього товару вже немає в кошику',
  'Product is out of stock': 'Товар закінчився',
  'Not enough stock': 'На складі недостатньо товару',
  'Cart is empty': 'Кошик порожній',
  'Some products are out of stock or unavailable':
    'Деяких товарів немає в потрібній кількості',
  'Prices changed since the cart was loaded':
    'Ціни на деякі товари змінились, перевірте суму',
  'Order not found': 'Замовлення не знайдено',
  'You can access only your own orders':
    'Це замовлення належить іншому покупцю',
  'Order status was changed concurrently, please retry':
    'Статус замовлення щойно змінився, оновіть сторінку і спробуйте ще раз',
  'Category not found': 'Категорію не знайдено',
  'Category does not exist': 'Обраної категорії не існує',
  'Category with this name or slug already exists':
    'Категорія з такою назвою вже існує',
  'Category has active products, move or archive them first':
    'У категорії є активні товари, перенесіть або архівуйте їх',
  'Category has archived products with orders, move them to another category first':
    'У категорії є архівні товари із замовленнями, перенесіть їх в іншу категорію',
  'Stock was changed by another operation (e.g. a purchase) while you were editing':
    'Поки ви редагували, залишок змінився',
  'minPrice must not be greater than maxPrice':
    'Мінімальна ціна не може бути більшою за максимальну',
  '"from" must be before "to"': 'Початкова дата має бути раніше кінцевої',
  'Only JPEG, PNG, WEBP or GIF images are allowed':
    'Підтримуються лише зображення JPEG, PNG, WEBP або GIF',
  'Image file is required (field "image")': 'Оберіть файл зображення',
  'File too large': 'Файл завеликий',
  'You do not have permission to perform this action':
    'Недостатньо прав для цієї дії',
  'Resource already exists': 'Такий запис уже існує',
  'Resource not found': 'Не знайдено',
  'Validation failed': 'Перевірте правильність заповнення полів',
};

const PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [
    /^At most (\d+) units per product$/,
    (m) => `Не більше ${m[1]} шт. одного товару`,
  ],
  [
    /^Cannot change order status from \w+ to \w+$/,
    () => 'Такий перехід статусу неможливий',
  ],
  [
    /^Status change .+ is not allowed for \w+$/,
    () => 'Недостатньо прав для такої зміни статусу',
  ],
  [
    /^Date range must not exceed (\d+) days$/,
    (m) => `Період не може перевищувати ${m[1]} днів`,
  ],
  [/^Image must be at most \d+ bytes$/, () => 'Зображення завелике'],
  [
    /^At most (\d+) addresses per account$/,
    (m) => `Можна зберегти не більше ${m[1]} адрес. Видаліть зайву в кабінеті.`,
  ],
];

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Перевірте введені дані',
  401: 'Потрібно увійти в акаунт',
  403: 'Недостатньо прав для цієї дії',
  404: 'Не знайдено',
  409: 'Дані щойно змінились, оновіть сторінку і спробуйте ще раз',
  413: 'Файл завеликий',
  429: 'Забагато спроб. Зачекайте хвилину і спробуйте знову.',
};

const CYRILLIC = /[А-Яа-яІіЇїЄєҐґ]/;

export function translateApiMessage(
  message: string,
  status: number | undefined,
): string {
  if (EXACT[message]) return EXACT[message];
  for (const [pattern, build] of PATTERNS) {
    const match = message.match(pattern);
    if (match) return build(match);
  }
  if (CYRILLIC.test(message)) return message;
  return (
    (status && STATUS_MESSAGES[status]) ||
    'Щось пішло не так. Спробуйте ще раз.'
  );
}

const FIELD_PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/must be an email$/, () => 'Введіть коректний email'],
  [
    /must contain at least one letter and one digit$/,
    () => 'Пароль має містити хоча б одну літеру і цифру',
  ],
  [
    /must be longer than or equal to (\d+) characters$/,
    (m) => `Мінімум ${m[1]} символів`,
  ],
  [
    /must be shorter than or equal to (\d+) characters$/,
    (m) => `Максимум ${m[1]} символів`,
  ],
  [/must not be less than ([\d.]+)$/, (m) => `Не менше ${m[1]}`],
  [/must not be greater than ([\d.]+)$/, (m) => `Не більше ${m[1]}`],
  [
    /must be a URL address$/,
    () => 'Введіть коректне посилання, що починається з https://',
  ],
  [/(should not be empty|must be a string)$/, () => "Обов'язкове поле"],
  [/must be an integer number$/, () => 'Введіть ціле число'],
  [/must be a number/, () => 'Введіть число'],
  [/should not exist$/, () => 'Невідоме поле'],
];

export function translateFieldError(message: string): string {
  if (CYRILLIC.test(message)) return message;
  for (const [pattern, build] of FIELD_PATTERNS) {
    const match = message.match(pattern);
    if (match) return build(match);
  }
  return 'Перевірте це поле';
}
