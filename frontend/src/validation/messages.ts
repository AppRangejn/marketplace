export const MSG = {
  required: "Обов'язкове поле",
  email: 'Введіть коректний email',
  min: (n: number) => `Мінімум ${n} символів`,
  max: (n: number) => `Максимум ${n} символів`,
  number: 'Введіть число',
  integer: 'Має бути ціле число',
  positive: 'Має бути більше нуля',
  nonNegative: 'Не може бути відʼємним',
  maxValue: (n: number) => `Не більше ${n}`,
  url: 'Введіть коректне посилання, що починається з https://',
};
