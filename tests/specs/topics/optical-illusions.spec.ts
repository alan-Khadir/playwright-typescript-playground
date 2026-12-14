// Tests for the Optical Illusions topic page (riddle that unlocks a panel with an iframe):
// - a correct answer shows the panel and the bonus content inside its iframe
// - accepting the reset question hides the panel and clears the answer
// - dismissing the reset question keeps the panel open and the answer in place
import { test, expect } from '../../fixtures';

test.describe('Optical Illusions', { tag: '@regression' }, () => {
  test('correct answer unlocks the panel and shows the bonus content in its iframe', async ({
    opticalIllusionsPage,
  }) => {
    await opticalIllusionsPage.goto();
    await opticalIllusionsPage.answerRiddle('illusion');

    await expect(opticalIllusionsPage.unlockedContentHeading).toBeVisible();
    await expect(opticalIllusionsPage.bonusContentHeading).toBeVisible();
    await expect(opticalIllusionsPage.bonusContentImage).toBeVisible();
  });

  test('accepting the reset question hides the panel and clears the answer', async ({
    opticalIllusionsPage,
  }) => {
    await opticalIllusionsPage.goto();
    await opticalIllusionsPage.answerRiddle('illusion');

    await expect(opticalIllusionsPage.unlockedContentHeading).toBeVisible();

    await opticalIllusionsPage.resetProgress('accept');

    await expect(opticalIllusionsPage.riddleAnswerInput).toHaveValue('');

    await expect(opticalIllusionsPage.unlockedContentHeading).toBeHidden();
  });

  test('dismissing the reset question keeps the panel open', async ({
    opticalIllusionsPage,
  }) => {
    await opticalIllusionsPage.goto();
    await opticalIllusionsPage.answerRiddle('illusion');

    await expect(opticalIllusionsPage.unlockedContentHeading).toBeVisible();
    const message = await opticalIllusionsPage.resetProgress('dismiss');
    expect(message).toBe(
      'Are you sure you want to reset your progress for this topic?',
    );

    await expect(opticalIllusionsPage.riddleAnswerInput).toHaveValue(
      'illusion',
    );

    await expect(opticalIllusionsPage.unlockedContentHeading).toBeVisible();
  });
});
