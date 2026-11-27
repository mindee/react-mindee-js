import multiPage from 'cypress/assets/multi-page.pdf';

import { openPDF } from './pdf';

const run = <T>(task: () => Promise<T>): Cypress.Chainable<T> =>
  cy.then(async () => await task());

/**
 * Records the workers created by pdf.js and the ones terminated. Kept in its
 * own spec so the shared worker is created after `window.Worker` is patched.
 */
const created: Worker[] = [];
const terminated: Worker[] = [];
const NativeWorker = window.Worker;

describe('shared pdf.js worker', () => {
  before(() => {
    window.Worker = class extends NativeWorker {
      constructor(...args: ConstructorParameters<typeof Worker>) {
        super(...args);
        created.push(this);
      }

      public override terminate(): void {
        terminated.push(this);
        super.terminate();
      }
    };
  });

  after(() => {
    window.Worker = NativeWorker;
  });

  it('opens documents on a new worker after the shared one crashed', () => {
    run(async () => {
      const first = await openPDF(multiPage);
      await first.destroy();
      const crashed = created.at(-1);
      // A dead worker never answers: without a new one the next open hangs.
      crashed?.terminate();
      crashed?.dispatchEvent(new ErrorEvent('error'));
      const next = await openPDF(multiPage);
      const image = await next.getPage(1, { resolution: 50_000 });
      await next.destroy();
      return { image, replaced: created.at(-1) !== crashed };
    }).should(({ image, replaced }) => {
      expect(image).to.match(/^blob:/);
      expect(replaced).to.equal(true);
    });
  });

  it('keeps documents open on an errored worker until they are destroyed', () => {
    run(async () => {
      const previous = await openPDF(multiPage);
      const errored = created.at(-1);
      if (errored === undefined) {
        throw new Error('No worker was created');
      }
      errored.dispatchEvent(new ErrorEvent('error'));
      const next = await openPDF(multiPage);
      const image = await previous.getPage(1, { resolution: 50_000 });
      const terminatedBeforeDestroy = terminated.includes(errored);
      await previous.destroy();
      const terminatedAfterDestroy = terminated.includes(errored);
      await next.destroy();
      return {
        image,
        replaced: created.at(-1) !== errored,
        terminatedBeforeDestroy,
        terminatedAfterDestroy,
      };
    }).should((result) => {
      expect(result.image).to.match(/^blob:/);
      expect(result.replaced).to.equal(true);
      expect(result.terminatedBeforeDestroy).to.equal(false);
      expect(result.terminatedAfterDestroy).to.equal(true);
    });
  });
});
