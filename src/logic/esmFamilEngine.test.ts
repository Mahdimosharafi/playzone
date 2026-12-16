import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ESM_FAMIL_CATEGORIES,
  ESM_FAMIL_LETTERS,
  generateBotEsmFamilAnswers,
  looksLikePlausiblePersianWord,
  normalizePersianWord,
  scoreEsmFamilRound,
  validateEsmFamilEntry,
} from './esmFamilEngine';

test('Persian normalization unifies Alef-maddah, Arabic Kaf/Ye, diacritics, and whitespace', () => {
  assert.equal(normalizePersianWord('  آرمان '), 'ارمان');
  assert.equal(normalizePersianWord('كبابي'), 'کبابی');
  assert.equal(normalizePersianWord('سُهِیْلْ'), 'سهیل');
  assert.equal(normalizePersianWord('موسى'), 'موسی');
  assert.equal(ESM_FAMIL_CATEGORIES.length, 6);
  assert.ok(ESM_FAMIL_LETTERS.includes('م'));
});

test('Common and compound Iranian names validate reliably across all letters', () => {
  const validNames: Array<[string, string]> = [
    ['س', 'سهیل'],
    ['س', 'سهیلا'],
    ['س', 'سیاوش'],
    ['س', 'سپیده'],
    ['س', 'ستاره'],
    ['ا', 'امین'],
    ['ا', 'آرمین'],
    ['ا', 'آرین'],
    ['ا', 'ایلیا'],
    ['ا', 'امیرمحمد'],
    ['ا', 'الهه'],
    ['م', 'مهران'],
    ['م', 'ملیکا'],
    ['م', 'متین'],
    ['م', 'محمدرضا'],
    ['د', 'داود'],
    ['ک', 'کیارش'],
    ['ن', 'نیوشا'],
  ];
  for (const [letter, name] of validNames) {
    assert.equal(
      validateEsmFamilEntry(letter, 'name', name).valid,
      true,
      `Expected ${name} under ${letter} to be valid`
    );
  }
});

test('Validation checks starting letter, single-letter prefix, plurals, extraValid, and rejects gibberish', () => {
  assert.equal(validateEsmFamilEntry('ا', 'name', 'آرمان').valid, true);
  assert.equal(validateEsmFamilEntry('ا', 'name', 'امیر').valid, true);
  assert.equal(validateEsmFamilEntry('ب', 'name', 'امیر').valid, false);
  assert.equal(validateEsmFamilEntry('ب', 'name', 'امیر').reason, 'wrong-letter');
  assert.equal(validateEsmFamilEntry('ب', 'name', 'بببب').valid, false);

  // Single character starting with the target letter should return 'too-short', not 'wrong-letter'
  const singleChar = validateEsmFamilEntry('ب', 'name', 'ب');
  assert.equal(singleChar.valid, false);
  assert.equal(singleChar.reason, 'too-short');

  // Plurals for objects/fruits/animals
  assert.equal(validateEsmFamilEntry('ک', 'object', 'کتاب‌ها').valid, true);
  assert.equal(validateEsmFamilEntry('س', 'fruit', 'سیبها').valid, true);

  // Server/online verified additions
  assert.equal(validateEsmFamilEntry('ه', 'name', 'هیراد').valid, true);
  assert.equal(
    validateEsmFamilEntry('ن', 'name', 'نام‌آزمایشی', { name: ['نام‌آزمایشی'] }).valid,
    true
  );

  // Random gibberish starting with the target letter must be strictly rejected
  const gibberish1 = validateEsmFamilEntry('س', 'name', 'سشضثق');
  assert.equal(gibberish1.valid, false);
  assert.equal(gibberish1.reason, 'not-in-dict');
  assert.equal(looksLikePlausiblePersianWord('سشضثق'), false);

  const gibberish2 = validateEsmFamilEntry('ب', 'city', 'بختشص');
  assert.equal(gibberish2.valid, false);
  assert.equal(gibberish2.reason, 'not-in-dict');
  assert.equal(looksLikePlausiblePersianWord('بختشص'), false);

  // Derived surname from valid name should be accepted
  assert.equal(validateEsmFamilEntry('س', 'family', 'سهرابی').valid, true);
});

test('Round scoring awards 10 for unique valid, 5 for duplicate valid, supports extraValid, and 0 for gibberish', () => {
  const result = scoreEsmFamilRound(
    'س',
    {
      p1: {
        name: 'سهیل',
        family: 'سلیمانی',
        city: 'ساری',
        fruit: 'سیب',
        animal: 'سمور',
        object: 'ساعت',
      },
      p2: {
        name: 'سهیل', // duplicate -> 5 each
        family: 'سهرابی', // unique -> 10
        city: 'تهران', // wrong letter -> 0
        fruit: 'سختشص', // gibberish starting with س -> 0
        animal: 'سنجاب', // unique -> 10
        object: 'سحرخیز', // verified via extraValid -> 10
      },
    },
    { object: ['سحرخیز'] }
  );

  assert.equal(result.perCategory.length, 6);
  // name collided -> 5/5; remaining 5 of p1 unique -> 50 -> total 55
  assert.equal(result.playerTotals.p1, 55);
  // p2: 5 + 10 + 0 + 0 + 10 + 10 = 35
  assert.equal(result.playerTotals.p2, 35);

  const bot = generateBotEsmFamilAnswers('ش', () => 0.3);
  assert.ok(bot.name.startsWith('ش'));
});
