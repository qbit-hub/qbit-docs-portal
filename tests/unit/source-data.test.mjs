import {expect, test} from 'bun:test';
import {readSourceData} from '../../scripts/source-data.mjs';

test('reads canonical literals without running the surrounding module', () => {
  const source = `import unknown from 'private-module';
  const copy = {en: {title: 'Overview'}, fa: {title: 'معرفی'}};
  throw new Error('not executed');`;
  expect(readSourceData(source, 'index.tsx', 'copy')).toEqual({
    en: {title: 'Overview'},
    fa: {title: 'معرفی'},
  });
});

test('fails closed on dynamic definitions or missing metadata', () => {
  expect(() => readSourceData('const copy = process.env;', 'index.tsx', 'copy'))
    .toThrow('Expected static copy data');
  expect(() => readSourceData('const ignored = [];', 'sidebars.ts', 'sidebars'))
    .toThrow('Expected static sidebars data');
});
