import { describe, expect, it } from 'vitest';
import { RenderBootstrapDemo } from '../app/render-bootstrap-demo';
import { createRenderBootstrap } from '@webgl-engine/render-webgl';

describe('demo-01-render-bootstrap public boundaries', () => {
  it('uses the render-webgl package root export and exposes a React component', () => {
    expect(typeof createRenderBootstrap).toBe('function');
    expect(typeof RenderBootstrapDemo).toBe('function');
  });
});
