// Tests for the Ancient Civilizations fact table:
// - sorting by Fact once marks the column ascending and lists the facts A to Z across both pages
// - sorting by Fact twice marks the column descending and lists the facts Z to A across both pages
import { test, expect } from '../../fixtures';

test.describe('Ancient Civilizations', { tag: '@regression' }, () => {
  test('sorts the facts from A to Z', async ({ ancientCivilizationsPage }) => {
    await ancientCivilizationsPage.goto();

    await ancientCivilizationsPage.sortByFact();

    await expect(ancientCivilizationsPage.factColumnHeader).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await expect(ancientCivilizationsPage.factCells).toHaveText([
      /^Ancient Egyptians/,
      /^Ancient Romans/,
      /^The Aztec/,
    ]);

    await ancientCivilizationsPage.nextPage();

    await expect(ancientCivilizationsPage.factCells).toHaveText([
      /^The Indus/,
      /^The Library/,
    ]);
  });

  test('sorts the facts from Z to A', async ({ ancientCivilizationsPage }) => {
    await ancientCivilizationsPage.goto();

    await ancientCivilizationsPage.sortByFact();
    await ancientCivilizationsPage.sortByFact();

    await expect(ancientCivilizationsPage.factColumnHeader).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await expect(ancientCivilizationsPage.factCells).toHaveText([
      /^The Library/,
      /^The Indus/,
      /^The Aztec/,
    ]);

    await ancientCivilizationsPage.nextPage();

    await expect(ancientCivilizationsPage.factCells).toHaveText([
      /^Ancient Romans/,
      /^Ancient Egyptians/,
    ]);
  });
});
