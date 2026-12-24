import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readCss = (path) => readFileSync(new URL(`../css/${path}`, import.meta.url), 'utf8');

/** Lee las variables `--nombre: valor` de un fragmento CSS. */
const readTokens = (css) =>
  Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));

const resolve = (tokens, name) => {
  const value = tokens[name];
  const reference = value?.match(/^var\((--[\w-]+)\)$/);
  return reference ? resolve(tokens, reference[1]) : value;
};

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/** Exige contraste WCAG AA (4,5:1) para cada par texto/fondo. */
const assertReadable = (label, tokens, pairs) => {
  pairs.forEach(([text, background]) => {
    const ratio = contrast(resolve(tokens, text), resolve(tokens, background));
    assert.ok(ratio >= 4.5, `${label}: ${text} sobre ${background} = ${ratio.toFixed(2)}`);
  });
};

const themeBlocks = (css, attribute) =>
  [...css.matchAll(new RegExp(`\\[${attribute}='(\\w+)'\\] \\{([^}]*--[^}]*)\\}`, 'g'))].map(([, name, body]) => [
    name,
    readTokens(body)
  ]);

test('la paleta de marca es legible', () => {
  const pairs = [];
  ['900', '700', '500'].forEach((ink) =>
    ['50', '100', '200'].forEach((paper) => pairs.push([`--color-ink-${ink}`, `--color-paper-${paper}`]))
  );
  ['950', '900', '800'].forEach((surface) =>
    ['--color-ink-300', '--color-accent-300', '--color-accent-400', '--color-paper-100'].forEach((text) =>
      pairs.push([text, `--color-brand-${surface}`])
    )
  );
  pairs.push(['--color-accent-700', '--color-paper-200']);
  assertReadable('marca', readTokens(readCss('tokens.css')), pairs);
});

test('los temas de la tienda son legibles', () => {
  const themes = themeBlocks(readCss('demos/catalogo.css'), 'data-theme');
  assert.equal(themes.length, 4);
  themes.forEach(([name, tokens]) =>
    assertReadable(name, tokens, [
      ['--st-ink', '--st-bg'],
      ['--st-ink-muted', '--st-bg'],
      ['--st-ink-subtle', '--st-bg'],
      ['--st-ink-subtle', '--st-surface-soft'],
      ['--st-accent', '--st-bg'],
      ['--st-on-brand', '--st-brand']
    ])
  );
});

test('los temas institucionales son legibles', () => {
  const themes = themeBlocks(readCss('demos/institucional.css'), 'data-theme');
  assert.equal(themes.length, 4);
  themes.forEach(([name, tokens]) =>
    assertReadable(name, tokens, [
      ['--in-ink', '--in-bg'],
      ['--in-ink-muted', '--in-surface-alt'],
      ['--in-ink-subtle', '--in-surface-alt'],
      ['--in-accent', '--in-bg'],
      ['--in-accent', '--in-surface-alt'],
      ['--in-on-brand', '--in-brand'],
      ['--in-output-accent', '--in-output-bg']
    ])
  );
});

test('gestión y suite de IA son legibles', () => {
  const web = readTokens(readCss('demos/gestion-web.css'));
  assertReadable('gestión web', { ...web, '--white': '#ffffff' }, [
    ['--white', '--saas-primary'],
    ['--saas-ink-500', '--saas-bg'],
    ['--saas-emerald', '--saas-emerald-soft'],
    ['--saas-amber', '--saas-amber-soft'],
    ['--saas-rose', '--saas-rose-soft']
  ]);

  const css = readCss('demos/gestion-app.css');
  const split = css.indexOf("body[data-app-theme='light']");
  [['pos oscuro', css.slice(0, split)], ['pos claro', css.slice(split, css.indexOf('color-scheme: light'))]].forEach(
    ([name, source]) =>
      assertReadable(name, readTokens(source), [
        ['--pos-text', '--pos-window'],
        ['--pos-muted', '--pos-surface'],
        ['--pos-placeholder', '--pos-input-bg'],
        ['--pos-emerald-ink', '--pos-emerald'],
        ['--pos-emerald-text', '--pos-surface'],
        ['--pos-accent', '--pos-window'],
        ['--pos-amber', '--pos-surface'],
        ['--pos-rose-text', '--pos-surface']
      ])
  );

  const ia = readTokens(readCss('demos/ia-suite.css'));
  assertReadable('suite IA', { ...ia, '--white': '#ffffff' }, [
    ['--white', '--ia-wa-header'],
    ['--white', '--ia-wa-send'],
    ['--ia-ink-500', '--ia-bg'],
    ['--ia-amber', '--ia-amber-soft'],
    ['--ia-rose', '--ia-rose-soft'],
    ['--ia-emerald', '--ia-emerald-soft']
  ]);
});
