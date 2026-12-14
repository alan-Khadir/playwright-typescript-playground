// Page object for the Optical Illusions topic (/html/dashboard.html?topic=Optical%20Illusions):
// its widget is a riddle. A correct answer shows a hidden panel, and the panel holds an iframe
// (a second page, embed.html, shown inside this one). Reset Progress asks through a browser confirm().
// Rules: docs/architecture.md, "Page objects". Walkthrough: docs/learning/walkthroughs.md#opticalillusionspage
import type { Locator, Page } from '@playwright/test';
import { TopicLayout } from '../../components/TopicLayout';

/** How resetProgress answers the browser's "Are you sure?" question: OK ('accept') or Cancel ('dismiss'). */
export type ResetAction = 'accept' | 'dismiss';

export class OpticalIllusionsPage {
  readonly layout: TopicLayout;
  readonly riddleAnswerInput: Locator;
  readonly checkAnswerButton: Locator;
  /** The iframe element itself. Private: specs only check what is inside it. */
  private readonly bonusContentIframe: Locator;
  /** Heading inside the iframe (embed.html), reached through contentFrame(). */
  readonly bonusContentHeading: Locator;
  readonly bonusContentImage: Locator;
  /** Heading of the panel around the iframe, outside it. Visible only once the riddle is solved. */
  readonly unlockedContentHeading: Locator;
  readonly resetProgressButton: Locator;

  constructor(private readonly page: Page) {
    this.layout = new TopicLayout(page);
    this.riddleAnswerInput = this.layout.widget.getByLabel('Your answer');
    this.checkAnswerButton = this.layout.widget.getByRole('button', {
      name: 'Check Answer',
    });
    this.bonusContentIframe = this.layout.widget.getByTitle(
      'Bonus content about Optical Illusions',
    );
    this.bonusContentHeading = this.bonusContentIframe
      .contentFrame()
      .getByRole('heading', { name: '🎭 Bonus Content Unlocked!' });
    this.bonusContentImage = this.bonusContentIframe
      .contentFrame()
      .getByRole('img', {
        name: 'Illustration representing the science of perception and optical illusions',
      });

    this.unlockedContentHeading = this.layout.widget.getByRole('heading', {
      name: 'Unlocked Content',
    });
    this.resetProgressButton = this.layout.widget.getByRole('button', {
      name: 'Reset Progress',
    });
  }

  async goto(): Promise<void> {
    await this.page.goto(
      `/html/dashboard.html?topic=${encodeURIComponent('Optical Illusions')}`,
    );
  }

  async answerRiddle(answer: string): Promise<void> {
    await this.riddleAnswerInput.fill(answer);
    await this.checkAnswerButton.click();
  }

  /** Clicks Reset Progress, answers the browser's confirm() with OK or Cancel, and returns its text.
   *  The listener goes first: the dialog opens during the click, and Playwright cancels
   *  any dialog that has no listener. Explained: docs/learning/concepts.md#browser-dialogs-confirm */
  async resetProgress(action: ResetAction): Promise<string> {
    let dialogMessage = '';
    this.page.once('dialog', async (dialog) => {
      dialogMessage = dialog.message();
      if (action === 'accept') {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
    });
    await this.resetProgressButton.click();
    return dialogMessage;
  }
}
