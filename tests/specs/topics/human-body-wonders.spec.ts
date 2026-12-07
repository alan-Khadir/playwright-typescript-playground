// Tests for the Human Body Wonders topic page (memory game):
// - two cards that don't match turn over, then turn back face down
// - finding all 4 pairs opens the win box, and Close shuts it
import { test, expect } from '../../fixtures';

test.describe('Human Body Wonders', { tag: '@regression' }, () => {
  test('A wrong pair turns back face down', async ({
    humanBodyWondersPage,
  }) => {
    await humanBodyWondersPage.goto();

    const { firstCard, secondCard } =
      await humanBodyWondersPage.clickTwoMismatchedCards();

    await expect(firstCard).toContainClass('flipped');
    await expect(secondCard).toContainClass('flipped');

    await expect(firstCard).not.toContainClass('flipped');
    await expect(secondCard).not.toContainClass('flipped');
  });

  test('Finding all pairs shows the win dialog, and Close shuts it', async ({
    humanBodyWondersPage,
  }) => {
    const pairTexts: string[] = [
      'The human brain can generate about 23 watts',
      'If you uncoiled all the DNA in your body',
      'Your nose can detect over one trillion',
      'The human eye can distinguish approximately',
    ];
    await humanBodyWondersPage.goto();

    await humanBodyWondersPage.clickMatchingPairCards(...pairTexts);
    await expect(humanBodyWondersPage.winDialog).toBeVisible();

    await expect(humanBodyWondersPage.winDialogHeading).toHaveText(
      '🎉 You Win!',
    );

    await humanBodyWondersPage.closeDialog();
    await expect(humanBodyWondersPage.winDialog).toBeHidden();
  });
});
