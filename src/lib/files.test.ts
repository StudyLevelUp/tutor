import { describe, expect, it } from 'vitest';
import { checkFile, maxMegabytes, mimeTypeOf } from './files';

const MB = 1024 * 1024;

describe('file checks', () => {
  it('accepts allowed types within the limit', () => {
    expect(checkFile({ name: 'a.jpg', type: 'image/jpeg', size: MB }, 'image')).toBeNull();
    expect(checkFile({ name: 'q.pdf', type: 'application/pdf', size: 20 * MB }, 'pdf')).toBeNull();
  });
  it('rejects other types, empty and oversized files', () => {
    expect(checkFile({ name: 'a.gif', type: 'image/gif', size: 10 }, 'image')).toBe('type');
    expect(checkFile({ name: 'a.png', type: 'image/png', size: 6 * MB }, 'image')).toBe('size');
    expect(checkFile({ name: 'a.png', type: 'image/png', size: 0 }, 'image')).toBe('empty');
    expect(checkFile({ name: 'v.avi', type: 'video/x-msvideo', size: 10 }, 'video')).toBe('type');
  });
  it('falls back to the extension when the browser gives no type', () => {
    expect(mimeTypeOf({ name: 'Lesson 1.MKV', type: '' })).toBe('video/x-matroska');
    expect(checkFile({ name: 'clip.mov', type: '', size: 10 }, 'video')).toBeNull();
    expect(mimeTypeOf({ name: 'noext', type: '' })).toBe('');
  });
  it('reports limits in megabytes', () => {
    expect(maxMegabytes('image')).toBe(5);
    expect(maxMegabytes('pdf')).toBe(25);
  });
});
