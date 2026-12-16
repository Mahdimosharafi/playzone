import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTriviaFromWikiSummaries, isAccessibleWikiTopic } from './liveParsers.ts';

test('isAccessibleWikiTopic filters obscure village stubs', () => {
  assert.equal(
    isAccessibleWikiTopic({
      title: 'کژوکا',
      extract: 'کژوکا روستایی در لهستان است که در استان پومرانی واقع شده‌است و جمعیت کمی دارد.',
    }),
    false
  );
  assert.equal(
    isAccessibleWikiTopic({
      title: 'مریخ',
      extract: 'مریخ چهارمین سیاره از خورشید در منظومه شمسی است و به سیاره سرخ شهرت دارد.',
    }),
    true
  );
});

test('buildTriviaFromWikiSummaries builds balanced readable questions', () => {
  const items = [
    {
      title: 'مریخ',
      extract: 'مریخ چهارمین سیاره منظومه شمسی است که سطح آن به دلیل اکسید آهن سرخ‌رنگ دیده می‌شود.',
    },
    {
      title: 'تهران',
      extract: 'تهران پایتخت و پرجمعیت‌ترین شهر کشور ایران است که در دامنه رشته‌کوه البرز قرار دارد.',
    },
    {
      title: 'حافظ',
      extract: 'حافظ شیرازی شاعر بزرگ سده هشتم هجری ایران و صاحب دیوان غزلیات مشهور فارسی است.',
    },
    {
      title: 'تخت جمشید',
      extract: 'تخت جمشید مجموعه‌ای از کاخ‌های باشکوه دوره هخامنشی در نزدیکی شهر شیراز در استان فارس است.',
    },
  ];
  const qs = buildTriviaFromWikiSummaries(items, 4, 'balanced');
  assert.equal(qs.length, 4);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.ok(!q.q.includes(q.options[q.correctIdx]));
  }
});
