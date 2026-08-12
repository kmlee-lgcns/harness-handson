import { describe, it, expect } from 'vitest';
import {
  MAX_PROMPT_LENGTH,
  isPromptWithinLimit,
  calculateCharCount,
  getCharCountDisplay,
  getRemainingCharCount,
  isNearLimit,
} from './promptLimit';

describe('calculateCharCount', () => {
  it('문자열의 길이를 반환한다', () => {
    expect(calculateCharCount('hello')).toBe(5);
  });

  it('한글 문자를 정확하게 센다', () => {
    expect(calculateCharCount('안녕하세요')).toBe(5);
  });

  it('빈 문자열은 0을 반환한다', () => {
    expect(calculateCharCount('')).toBe(0);
  });

  it('이모지와 특수문자를 포함한 문자열을 센다', () => {
    expect(calculateCharCount('hello 👋 world')).toBe(14);
  });

  it('공백을 포함하여 센다', () => {
    expect(calculateCharCount('hello world')).toBe(11);
  });
});

describe('getCharCountDisplay', () => {
  it('현재 글자수와 최대값을 "현재 / 최대" 형식으로 반환한다', () => {
    expect(getCharCountDisplay(10, 500)).toBe('10 / 500');
  });

  it('0글자일 때를 처리한다', () => {
    expect(getCharCountDisplay(0, 500)).toBe('0 / 500');
  });

  it('최대값에 도달했을 때를 처리한다', () => {
    expect(getCharCountDisplay(500, 500)).toBe('500 / 500');
  });

  it('커스텀 최대값을 지원한다', () => {
    expect(getCharCountDisplay(75, 100)).toBe('75 / 100');
  });
});

describe('getRemainingCharCount', () => {
  it('사용한 글자수를 뺀 나머지를 반환한다', () => {
    expect(getRemainingCharCount(10, 500)).toBe(490);
  });

  it('0글자 사용했으면 max와 같다', () => {
    expect(getRemainingCharCount(0, 500)).toBe(500);
  });

  it('정확히 max만큼 사용했으면 0을 반환한다', () => {
    expect(getRemainingCharCount(500, 500)).toBe(0);
  });
});

describe('isNearLimit', () => {
  it('사용률이 90% 미만이면 false를 반환한다', () => {
    expect(isNearLimit(89, 100)).toBe(false);
  });

  it('사용률이 정확히 90%이면 true를 반환한다', () => {
    expect(isNearLimit(90, 100)).toBe(true);
  });

  it('사용률이 90%를 초과하면 true를 반환한다', () => {
    expect(isNearLimit(95, 100)).toBe(true);
  });
});

describe('isPromptWithinLimit', () => {
  it('500자 이하이면 true를 반환한다', () => {
    expect(isPromptWithinLimit('a'.repeat(10))).toBe(true);
  });

  it('정확히 500자이면 true를 반환한다', () => {
    expect(isPromptWithinLimit('a'.repeat(MAX_PROMPT_LENGTH))).toBe(true);
  });

  it('501자이면 false를 반환한다', () => {
    expect(isPromptWithinLimit('a'.repeat(MAX_PROMPT_LENGTH + 1))).toBe(false);
  });

  it('빈 문자열이면 true를 반환한다', () => {
    expect(isPromptWithinLimit('')).toBe(true);
  });
});
