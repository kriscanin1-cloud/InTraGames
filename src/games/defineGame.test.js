import test from 'node:test';
import assert from 'node:assert/strict';
import { modernCountryIn } from './defineGame.js';

test('catalog texts name people, culture, region and era, never a present-day country', () => {
  for (const bad of ['Russia', 'Тыва (Россия)', 'Малайзия, Индонезия', 'Frankreich', 'Spanish book', 'Nigeria and Niger', 'Hawaii', 'Гавайи', 'Türkei']) {
    assert.ok(modernCountryIn(bad) !== null, bad);
  }
  for (const ok of ['Tai peoples, Southeast Asia', 'Māori, Polynesia', 'Native Hawaiians, Polynesia', 'Гавайцы, Полинезия', 'Sahel peoples, West Africa', 'Malagasy peoples, Indian Ocean', 'Малагасийцы, Индийский океан', 'Malagasy, Indischer Ozean', 'Zuni, Southwest of North America', 'Medieval Iberia and the Maghreb', 'Sápmi (South Sámi)', 'Himalaya', 'Vikings, Northern Europe']) {
    assert.equal(modernCountryIn(ok), null, ok);
  }
});
