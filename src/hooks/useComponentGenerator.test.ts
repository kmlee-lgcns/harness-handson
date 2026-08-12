import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useComponentGenerator } from './useComponentGenerator';

describe('useComponentGenerator', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('localStorage persistence', () => {
    it('should save components to localStorage when a new component is generated', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ code: 'const Component = () => <div>Test</div>' }),
        })
      ) as any;

      const { result } = renderHook(() => useComponentGenerator());

      await act(async () => {
        await result.current.generate('test prompt', undefined, 'google');
      });

      const stored = localStorage.getItem('components');
      expect(stored).toBeTruthy();

      const parsed = JSON.parse(stored!);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed.length).toBe(1);
      expect(parsed[0].prompt).toBe('test prompt');
      expect(parsed[0].code).toBe('const Component = () => <div>Test</div>');
    });

    it('should load components from localStorage on initialization', () => {
      const mockComponent = {
        id: 'test-id',
        prompt: 'existing prompt',
        code: 'const Existing = () => <div>Existing</div>',
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem('components', JSON.stringify([mockComponent]));

      const { result } = renderHook(() => useComponentGenerator());

      expect(result.current.components.length).toBe(1);
      expect(result.current.components[0].prompt).toBe('existing prompt');
      expect(result.current.components[0].code).toBe('const Existing = () => <div>Existing</div>');
    });

    it('should update localStorage when a component is removed', async () => {
      const mockComponent = {
        id: 'test-id',
        prompt: 'test prompt',
        code: 'const Component = () => <div>Test</div>',
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem('components', JSON.stringify([mockComponent]));

      const { result } = renderHook(() => useComponentGenerator());

      expect(result.current.components.length).toBe(1);

      act(() => {
        result.current.removeComponent('test-id');
      });

      expect(result.current.components.length).toBe(0);

      const stored = localStorage.getItem('components');
      expect(stored).toBe('[]');
    });

    it('should clear localStorage when clearAll is called', async () => {
      const mockComponent = {
        id: 'test-id',
        prompt: 'test prompt',
        code: 'const Component = () => <div>Test</div>',
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem('components', JSON.stringify([mockComponent]));

      const { result } = renderHook(() => useComponentGenerator());

      expect(result.current.components.length).toBe(1);

      act(() => {
        result.current.clearAll();
      });

      expect(result.current.components.length).toBe(0);

      const stored = localStorage.getItem('components');
      expect(stored).toBe('[]');
    });

    it('should handle invalid localStorage data gracefully', () => {
      localStorage.setItem('components', 'invalid json');

      const { result } = renderHook(() => useComponentGenerator());

      expect(result.current.components.length).toBe(0);
    });

    it('should preserve createdAt as Date object after loading from localStorage', () => {
      const now = new Date();
      const mockComponent = {
        id: 'test-id',
        prompt: 'test prompt',
        code: 'const Component = () => <div>Test</div>',
        createdAt: now.toISOString(),
      };

      localStorage.setItem('components', JSON.stringify([mockComponent]));

      const { result } = renderHook(() => useComponentGenerator());

      expect(result.current.components[0].createdAt instanceof Date).toBe(true);
    });
  });
});
