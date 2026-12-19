import { buildRankShare, buildWeeklyShare } from '../careerShare';

const learning = { ideas: 34, books: 12, minutes: 96, week: { stories: 5, minutes: 22, books: 3 } };

describe('career share copy', () => {
  it('keeps numbers in the stats panel and adds a viewer hook for a title', () => {
    const share = buildRankShare({ titleKey: 'careerNode.horizonTraveler.title', pathId: 'exploration', learning, name: 'Ayşe', lang: 'tr' });
    expect(share.line).toBe('Ayşe yeni bir unvan kazandı: Ufuk Gezgini.');
    expect(share.hook).toBe('Sıradaki Ufuk Gezgini sen misin?');
    expect(share.pathLabel).toBe('Keşif Yolu');
    expect(share.stats.map((item) => item.value)).toEqual([12, 34, 96]);
  });

  it('falls back to a number-free line and hides the common path', () => {
    const share = buildRankShare({ titleKey: 'careerNode.firstLight.title', pathId: 'common', learning: { ideas: 0, books: 0 }, name: '', lang: 'en' });
    expect(share.line).toBe('An Albor reader just earned a new title: First Light.');
    expect(share.stats).toBeNull();
    expect(share.pathLabel).toBeNull();
  });

  it('builds the weekly recap', () => {
    const share = buildWeeklyShare({ learning, currentTitleKey: 'careerNode.thinker.title', name: 'Mert', lang: 'tr' });
    expect(share.line).toBe('Mert bu hafta 3 kitaptan 5 fikir öğrendi.');
    expect(share.subLabel).toBe('Unvan: Derin Düşünür');
    expect(share.stats.map((item) => item.value)).toEqual([5, 3, 22]);
  });
});

describe('agenda page share', () => {
  const { buildAgendaPageShare } = require('../careerShare');
  const path = { id: 'p1', title: 'Yapay zekâ ve iş', idea: 'Araçlar değişir, yargı kalır.', completedDay: '2026-12-19', inWindow: false };

  test('buildAgendaPageShare: tema adı başlıkta, inWindow etiketi yalnızca pencere içinde', () => {
    const outside = buildAgendaPageShare({ path, lang: 'tr' });
    expect(outside.rankTitle).toBe('Yapay zekâ ve iş');
    expect(outside.kicker).toBe('Gündem Yolu');
    expect(outside.pathLabel).toBeNull();
    expect(outside.stats).toBeNull();
    expect(outside.earnedDate).toBe('2026-12-19');
    expect(outside.headingKey).toBe('agenda.page.share');
    expect(Object.keys(outside).sort()).toEqual(expect.arrayContaining(['kind', 'kicker', 'rankTitle', 'pathLabel', 'line', 'hook', 'stats', 'visualKey', 'earnedDate']));
    const inside = buildAgendaPageShare({ path: { ...path, inWindow: true }, lang: 'tr' });
    expect(inside.pathLabel).toBe('Gündemdeyken tamamlandı');
  });

  // Existing share builders never put reader-saved text on a card, so the
  // takeaway stays on the earned screen only (controller ruling 3).
  test('buildAgendaPageShare: takeaway paylaşım kartına girmez', () => {
    const plain = buildAgendaPageShare({ path, lang: 'tr' });
    const withTakeaway = buildAgendaPageShare({ path, takeaway: 'Kaydedilen içgörü metni', lang: 'tr' });
    expect(withTakeaway).toEqual(plain);
    expect(JSON.stringify(withTakeaway)).not.toContain('Kaydedilen içgörü metni');
  });

  test('buildAgendaPageShare: dört dilde metin döner', () => {
    expect(buildAgendaPageShare({ path, lang: 'tr' }).line).toBe('"Yapay zekâ ve iş" yolunu tamamladım.');
    expect(buildAgendaPageShare({ path, lang: 'en' }).line).toBe('I completed the "Yapay zekâ ve iş" path.');
    expect(buildAgendaPageShare({ path, lang: 'es' }).line).toBe('Completé la ruta "Yapay zekâ ve iş".');
    expect(buildAgendaPageShare({ path, lang: 'de' }).line).toBe('Ich habe den Pfad „Yapay zekâ ve iş“ abgeschlossen.');
    expect(buildAgendaPageShare({ path: { ...path, inWindow: true }, lang: 'de' }).pathLabel).toBe('Abgeschlossen, als er noch aktuell war');
  });
});
