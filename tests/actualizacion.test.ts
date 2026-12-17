import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codigoDeVersion, hayNueva, leerRelease, tamanoATexto } from '../src/lib/kit/actualizacion.ts';

const release = {
  tag_name: 'v0.1.14',
  draft: false,
  prerelease: false,
  body: 'APK firmado: se instala encima de la versión anterior sin perder los datos. Cambios: Arreglo del crédito UVA',
  assets: [
    { name: 'notas.txt', browser_download_url: 'https://github.com/x/notas.txt', size: 10 },
    { name: 'kit-del-broker-0.1.14.apk', browser_download_url: 'https://github.com/teico2000/kit-del-broker/releases/download/v0.1.14/kit-del-broker-0.1.14.apk', size: 52428800 },
  ],
};

test('actualización: número de build de la versión', () => {
  assert.equal(codigoDeVersion('0.1.14'), 14);
  assert.equal(codigoDeVersion('v0.1.7'), 7);
  assert.equal(codigoDeVersion('1.0'), null);
  assert.equal(codigoDeVersion(undefined), null);
  assert.equal(codigoDeVersion('v0.1.14-beta'), null);
});

test('actualización: lee el Release de GitHub', () => {
  const r = leerRelease(release)!;
  assert.equal(r.version, '0.1.14');
  assert.equal(r.codigo, 14);
  assert.equal(r.archivo, 'kit-del-broker-0.1.14.apk');
  assert.ok(r.urlApk.endsWith('.apk'));
  assert.equal(r.notas, 'Arreglo del crédito UVA');
  assert.equal(tamanoATexto(r.bytes), '50 MB');
});

test('actualización: descarta Releases sin APK, borradores o con datos raros', () => {
  assert.equal(leerRelease(null), null);
  assert.equal(leerRelease({ message: 'API rate limit exceeded' }), null);
  assert.equal(leerRelease({ ...release, assets: [] }), null);
  assert.equal(leerRelease({ ...release, draft: true }), null);
  assert.equal(leerRelease({ ...release, tag_name: 'ultima' }), null);
  assert.equal(leerRelease({ ...release, assets: [{ name: 'a.apk', browser_download_url: 'http://inseguro/a.apk' }] }), null);
});

test('actualización: solo avisa si el Release es más nuevo', () => {
  const r = leerRelease(release);
  assert.equal(hayNueva('0.1.13', r), true);
  assert.equal(hayNueva('0.1.14', r), false);
  assert.equal(hayNueva('0.1.20', r), false);
  assert.equal(hayNueva('0.1', r), false); // versión de desarrollo
  assert.equal(hayNueva('0.1.13', null), false);
});
