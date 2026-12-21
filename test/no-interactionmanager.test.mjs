// Regression : InteractionManager a été retiré du cœur de React Native.
// Le screen Mouvements ne doit plus l'importer ni l'utiliser.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

describe('API retirées de React Native', () => {
  it('MovementsScreen n’utilise plus InteractionManager', async () => {
    const source = await readFile(new URL('../src/screens/MovementsScreen.js', import.meta.url), 'utf8');

    assert.ok(
      !/import[^;]*\bInteractionManager\b/.test(source),
      'InteractionManager ne doit plus être importé'
    );
    assert.ok(
      !/InteractionManager\.runAfterInteractions/.test(source),
      'runAfterInteractions n’est plus disponible dans React Native'
    );
  });
});