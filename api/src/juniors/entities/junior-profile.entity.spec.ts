import { JuniorLevel, levelFromScore } from './junior-profile.entity';

describe('levelFromScore', () => {
  it('asigna el nivel por rangos', () => {
    expect(levelFromScore(0)).toBe(JuniorLevel.INICIAL);
    expect(levelFromScore(39)).toBe(JuniorLevel.INICIAL);
    expect(levelFromScore(40)).toBe(JuniorLevel.EN_DESARROLLO);
    expect(levelFromScore(64)).toBe(JuniorLevel.EN_DESARROLLO);
    expect(levelFromScore(65)).toBe(JuniorLevel.SOLIDO);
    expect(levelFromScore(84)).toBe(JuniorLevel.SOLIDO);
    expect(levelFromScore(85)).toBe(JuniorLevel.DESTACADO);
    expect(levelFromScore(100)).toBe(JuniorLevel.DESTACADO);
  });
});
