import { useState } from 'react';
import dummyImage from 'cypress/assets/demo.jpg';
import { dummyShapes } from 'cypress/assets/shapes';
import type { Stage } from 'konva/lib/Stage';

import { CONTAINER_STYLE, loadDist, type DistLibrary } from './helpers';

const containerId = 'annotationLens';

const mountLens = (
  lib: DistLibrary,
  props: {
    zoomLevel?: number;
    pointerPosition?: { x: number; y: number };
  } = {},
): Cypress.Chainable<() => Stage> => {
  let stage: Stage | undefined;
  return cy
    .mount(
      <lib.AnnotationLens
        id={containerId}
        data={{ image: dummyImage, shapes: dummyShapes }}
        style={CONTAINER_STYLE}
        getStage={(value) => {
          stage = value;
        }}
        {...props}
      />,
    )
    .then(() => {
      cy.get(`#${containerId} canvas`).should('have.length.at.least', 1);
    })
    .then(() => (): Stage => {
      if (stage === undefined) {
        throw new Error('getStage was never called');
      }
      return stage;
    });
};

describe('built library AnnotationLens', () => {
  it('mounts with the image and every shape drawn', () => {
    loadDist().then((lib) => {
      mountLens(lib).then((stage) => {
        cy.wrap(null).should(() => {
          expect(stage().find('Line')).to.have.length(dummyShapes.length);
          expect(stage().findOne('Image')).to.not.equal(undefined);
        });
      });
    });
  });

  it('scales the stage by the requested zoomLevel', () => {
    loadDist().then((lib) => {
      mountLens(lib, { zoomLevel: 2.5 }).then((stage) => {
        cy.wrap(null).should(() => {
          expect(stage().scaleX()).to.be.closeTo(2.5, 0.001);
          expect(stage().scaleY()).to.be.closeTo(2.5, 0.001);
        });
      });
    });
  });

  it('moves the already mounted stage when the pointer position prop changes', () => {
    loadDist().then((lib) => {
      let stage: Stage | undefined;
      const stageOrThrow = (): Stage => {
        if (stage === undefined) {
          throw new Error('getStage was never called');
        }
        return stage;
      };

      /**
       * Harness owning the pointer position as React state so that the test
       * updates the prop of the same mounted lens instead of remounting it.
       */
      const PointerHarness = (): React.JSX.Element => {
        const [pointerPosition, setPointerPosition] = useState({
          x: 0.2,
          y: 0.2,
        });
        return (
          <>
            <button
              data-cy="move-pointer"
              onClick={() => {
                setPointerPosition({ x: 0.8, y: 0.8 });
              }}
            >
              move pointer
            </button>
            <lib.AnnotationLens
              id={containerId}
              data={{ image: dummyImage, shapes: dummyShapes }}
              style={CONTAINER_STYLE}
              pointerPosition={pointerPosition}
              getStage={(value) => {
                stage = value;
              }}
            />
          </>
        );
      };

      cy.mount(<PointerHarness />);
      cy.wrap(null).should(() => {
        expect(stageOrThrow().findOne('Image')).to.not.equal(undefined);
      });
      cy.wrap(null).then(() => {
        const initialStage = stageOrThrow();
        const initialPosition = initialStage.position();
        cy.get('[data-cy="move-pointer"]').click();
        cy.wrap(null).should(() => {
          expect(stageOrThrow()).to.equal(initialStage);
          const position = stageOrThrow().position();
          expect(position.x).to.not.equal(initialPosition.x);
          expect(position.y).to.not.equal(initialPosition.y);
        });
      });
    });
  });

  it('logs an error and draws no shapes when the next image fails to load', () => {
    cy.intercept('GET', '/broken-image.jpg', {
      statusCode: 200,
      headers: { 'content-type': 'image/jpeg' },
      body: 'not an image',
    });
    loadDist().then((lib) => {
      cy.window().then((win) => {
        cy.spy(win.console, 'error').as('consoleError');
      });
      let stage: Stage | undefined;
      const ImageSwitcher = (): React.JSX.Element => {
        const [image, setImage] = useState(dummyImage);
        return (
          <>
            <button
              data-cy="broken-image"
              onClick={() => {
                setImage('/broken-image.jpg');
              }}
            >
              broken image
            </button>
            <lib.AnnotationLens
              id={containerId}
              data={{ image, shapes: dummyShapes }}
              style={CONTAINER_STYLE}
              getStage={(value) => {
                stage = value;
              }}
            />
          </>
        );
      };
      cy.mount(<ImageSwitcher />);
      cy.wrap(null).should(() => {
        expect(stage?.find('Line')).to.have.length(dummyShapes.length);
      });
      cy.get('[data-cy="broken-image"]').click();
      cy.get('@consoleError').should(
        'have.been.calledWith',
        'AnnotationLens : the image could not be loaded',
      );
      cy.wrap(null).then(() => {
        expect(stage?.find('Line')).to.have.length(0);
      });
    });
  });
});
