import { useState } from 'react';
import type { AnnotationShape, AnnotationViewerOptions } from '@/index';
import anotherDummyImage from 'cypress/assets/another-demo.jpg';
import dummyImage from 'cypress/assets/demo.jpg';
import { dummyShapes } from 'cypress/assets/shapes';
import type { Line } from 'konva/lib/shapes/Line';
import type { Stage } from 'konva/lib/Stage';

import { CONTAINER_STYLE, loadDist, type DistLibrary } from './helpers';

const containerId = 'annotationViewer';
const SHAPE_HIT = { x: 350, y: 50 };
const EMPTY_AREA = { x: 10, y: 10 };

type MountResult = { stage: () => Stage };

/**
 * Mounts the built AnnotationViewer with the demo image and shapes.
 */
const mountViewer = (
  lib: DistLibrary,
  props: {
    shapes?: AnnotationShape[];
    options?: AnnotationViewerOptions;
    orientation?: 0 | 90 | 180 | 270;
    customZoomLevel?: number;
    onShapeClick?: (shape: AnnotationShape) => void;
    onShapeMouseEnter?: (shape: AnnotationShape) => void;
    onShapeMouseLeave?: (shape: AnnotationShape) => void;
    onShapeMultiSelect?: (shapes: AnnotationShape[]) => void;
    getPointerPosition?: (position: { x: number; y: number }) => void;
  } = {},
): Cypress.Chainable<MountResult> => {
  let stage: Stage | undefined;
  const { shapes = dummyShapes, orientation, ...rest } = props;
  return cy
    .mount(
      <lib.AnnotationViewer
        id={containerId}
        data={{ image: dummyImage, shapes, orientation }}
        style={CONTAINER_STYLE}
        getStage={(value) => {
          stage = value;
        }}
        {...rest}
      />,
    )
    .then(() => {
      cy.get(`#${containerId} canvas`).should('have.length.at.least', 1);
    })
    .then(() => ({
      stage: (): Stage => {
        if (stage === undefined) {
          throw new Error('getStage was never called');
        }
        return stage;
      },
    }));
};

/**
 * Mounts the built AnnotationViewer with buttons that switch it to the next
 * image of the list or set customZoomLevel to 0, keeping the same instance.
 */
const mountImageSwitcher = (
  lib: DistLibrary,
  images: string[],
  initialZoomLevel?: number,
): Cypress.Chainable<MountResult> => {
  let stage: Stage | undefined;
  const ImageSwitcher = (): React.JSX.Element => {
    const [index, setIndex] = useState(0);
    const [zoomLevel, setZoomLevel] = useState(initialZoomLevel);
    return (
      <>
        <button
          data-cy="next-image"
          onClick={() => {
            setIndex((value) => value + 1);
          }}
        >
          next image
        </button>
        <button
          data-cy="zero-zoom"
          onClick={() => {
            setZoomLevel(0);
          }}
        >
          zero zoom
        </button>
        <lib.AnnotationViewer
          id={containerId}
          data={{ image: images[index], shapes: dummyShapes }}
          customZoomLevel={zoomLevel}
          style={CONTAINER_STYLE}
          getStage={(value) => {
            stage = value;
          }}
        />
      </>
    );
  };
  return cy.mount(<ImageSwitcher />).then(() => ({
    stage: (): Stage => {
      if (stage === undefined) {
        throw new Error('getStage was never called');
      }
      return stage;
    },
  }));
};

/**
 * Mounts the built AnnotationViewer with buttons that move to the next options
 * of the list or re-render with the same ones. `optionsAt` is called on every
 * render, so the viewer gets a new (but equal) options object each time.
 */
const mountOptionsSwitcher = (
  lib: DistLibrary,
  optionsAt: (step: number) => AnnotationViewerOptions,
): Cypress.Chainable<MountResult> => {
  let stage: Stage | undefined;
  const OptionsSwitcher = (): React.JSX.Element => {
    const [step, setStep] = useState(0);
    const [, setRenderCount] = useState(0);
    return (
      <>
        <button
          data-cy="next-options"
          onClick={() => {
            setStep((value) => value + 1);
          }}
        >
          next options
        </button>
        <button
          data-cy="rerender"
          onClick={() => {
            setRenderCount((value) => value + 1);
          }}
        >
          rerender
        </button>
        <lib.AnnotationViewer
          id={containerId}
          data={{ image: dummyImage, shapes: dummyShapes }}
          options={optionsAt(step)}
          style={CONTAINER_STYLE}
          getStage={(value) => {
            stage = value;
          }}
        />
      </>
    );
  };
  return cy.mount(<OptionsSwitcher />).then(() => ({
    stage: (): Stage => {
      if (stage === undefined) {
        throw new Error('getStage was never called');
      }
      return stage;
    },
  }));
};

const waitForShapes = (stage: () => Stage, count: number): void => {
  cy.wrap(null).should(() => {
    expect(stage().find('Line')).to.have.length(count);
  });
};

describe('built library AnnotationViewer', () => {
  it('draws one Konva.Line per shape, addressable by the shape id', () => {
    loadDist().then((lib) => {
      mountViewer(lib).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          dummyShapes.forEach((shape) => {
            expect(stage().findOne(`#${shape.id}`)).to.not.equal(undefined);
          });
        });
      });
    });
  });

  it('redraws the existing stage when the shapes prop changes after mount', () => {
    loadDist().then((lib) => {
      let stage: Stage | undefined;
      const stageOrThrow = (): Stage => {
        if (stage === undefined) {
          throw new Error('getStage was never called');
        }
        return stage;
      };

      /**
       * Harness owning the shapes as React state so that the test can push a
       * new prop value into the same mounted viewer instead of remounting.
       */
      const ShapesHarness = (): React.JSX.Element => {
        const [shapes, setShapes] = useState(dummyShapes.slice(0, 2));
        return (
          <>
            <button
              data-cy="add-shapes"
              onClick={() => {
                setShapes(dummyShapes);
              }}
            >
              add shapes
            </button>
            <lib.AnnotationViewer
              id={containerId}
              data={{ image: dummyImage, shapes }}
              style={CONTAINER_STYLE}
              getStage={(value) => {
                stage = value;
              }}
            />
          </>
        );
      };

      cy.mount(<ShapesHarness />);
      waitForShapes(stageOrThrow, 2);
      cy.wrap(null).then(() => {
        const initialStage = stageOrThrow();
        cy.get('[data-cy="add-shapes"]').click();
        waitForShapes(stageOrThrow, dummyShapes.length);
        cy.wrap(null).should(() => {
          expect(stageOrThrow()).to.equal(initialStage);
        });
      });
    });
  });

  it('fires enter, click and leave callbacks with the matching shape', () => {
    const onShapeClick = cy.spy().as('onShapeClick');
    const onShapeMouseEnter = cy.spy().as('onShapeMouseEnter');
    const onShapeMouseLeave = cy.spy().as('onShapeMouseLeave');
    loadDist().then((lib) => {
      mountViewer(lib, {
        onShapeClick,
        onShapeMouseEnter,
        onShapeMouseLeave,
      }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
      });
    });

    cy.get(`#${containerId} .konvajs-content`).trigger(
      'mousemove',
      SHAPE_HIT.x,
      SHAPE_HIT.y,
    );
    cy.get('@onShapeMouseEnter').should(
      'have.been.calledOnceWith',
      dummyShapes[1],
    );

    cy.get(`#${containerId}`).click(SHAPE_HIT.x, SHAPE_HIT.y);
    cy.get('@onShapeClick').should('have.been.calledOnceWith', dummyShapes[1]);

    cy.get(`#${containerId} .konvajs-content`).trigger(
      'mousemove',
      EMPTY_AREA.x,
      EMPTY_AREA.y,
    );
    cy.get('@onShapeMouseLeave').should(
      'have.been.calledOnceWith',
      dummyShapes[1],
    );
  });

  it('passes polygons to options callbacks that resolve back to their shape', () => {
    type PolygonEvent = 'enter' | 'click' | 'leave';
    const resolved: Record<PolygonEvent, unknown[]> = {
      enter: [],
      click: [],
      leave: [],
    };
    loadDist().then((lib) => {
      const resolve =
        (key: PolygonEvent) =>
        (polygon: Line): void => {
          resolved[key].push(
            (polygon.attrs as { shape?: unknown }).shape,
            polygon.getAttr('shape'),
            lib.getShapeFromNode(polygon),
          );
        };
      mountViewer(lib, {
        options: {
          onMouseEnter: resolve('enter'),
          onClick: resolve('click'),
          onMouseLeave: resolve('leave'),
        },
      }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
      });
    });

    cy.get(`#${containerId} .konvajs-content`).trigger(
      'mousemove',
      SHAPE_HIT.x,
      SHAPE_HIT.y,
    );
    cy.get(`#${containerId}`).click(SHAPE_HIT.x, SHAPE_HIT.y);
    cy.get(`#${containerId} .konvajs-content`).trigger(
      'mousemove',
      EMPTY_AREA.x,
      EMPTY_AREA.y,
    );
    cy.wrap(null).should(() => {
      const expected = [dummyShapes[1], dummyShapes[1], dummyShapes[1]];
      expect(resolved.enter).to.deep.equal(expected);
      expect(resolved.click).to.deep.equal(expected);
      expect(resolved.leave).to.deep.equal(expected);
    });
  });

  it('reports relative pointer positions within [0, 1] while hovering the image', () => {
    const getPointerPosition = cy.spy().as('getPointerPosition');
    loadDist().then((lib) => {
      mountViewer(lib, { getPointerPosition }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
      });
    });
    cy.get(`#${containerId} .konvajs-content`).trigger(
      'mousemove',
      SHAPE_HIT.x,
      SHAPE_HIT.y,
    );
    cy.get<sinon.SinonSpy>('@getPointerPosition').should((spy) => {
      expect(spy.called).to.equal(true);
      const { x, y } = spy.lastCall.args[0] as { x: number; y: number };
      expect(x).to.be.within(0, 1);
      expect(y).to.be.within(0, 1);
    });
  });

  it('does not create a selection rectangle unless enableSelection is set', () => {
    loadDist().then((lib) => {
      mountViewer(lib).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.get(`#${containerId}`)
          .children()
          .trigger('keydown', { altKey: true, ctrlKey: true })
          .trigger('mousedown', { which: 1, clientX: 10, clientY: 10 })
          .trigger('mousemove', { which: 1, clientX: 600, clientY: 300 });
        cy.wrap(null).should(() => {
          expect(stage().find('Rect')).to.have.length(0);
        });
        cy.get(`#${containerId}`)
          .trigger('mouseup')
          .trigger('keyup', { altKey: true, ctrlKey: true });
      });
    });
  });

  it('reports the shapes enclosed by a selection rectangle when enableSelection is set', () => {
    const onShapeMultiSelect = cy.spy().as('onShapeMultiSelect');
    loadDist().then((lib) => {
      mountViewer(lib, {
        options: { enableSelection: true },
        onShapeMultiSelect,
      }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
      });
    });
    cy.get(`#${containerId}`)
      .children()
      .trigger('keydown', { altKey: true, ctrlKey: true })
      .trigger('mousedown', { which: 1, clientX: 10, clientY: 10 })
      .trigger('mousemove', { which: 1, clientX: 600, clientY: 300 });
    cy.get(`#${containerId}`)
      .trigger('mouseup')
      .trigger('keyup', { altKey: true, ctrlKey: true });
    cy.get('@onShapeMultiSelect').should(
      'have.been.calledOnceWithExactly',
      dummyShapes.slice(0, 2),
    );
  });

  it('makes the stage draggable when Ctrl is released after zooming in while held', () => {
    loadDist().then((lib) => {
      mountViewer(lib, { options: { enableSelection: true } }).then(
        ({ stage }) => {
          waitForShapes(stage, dummyShapes.length);
          cy.get(`#${containerId}`).trigger('keydown', {
            key: 'Control',
            ctrlKey: true,
          });
          cy.get(`#${containerId}`).trigger('wheel', { deltaY: -60 });
          cy.get(`#${containerId}`).trigger('keyup', { key: 'Control' });
          cy.wrap(null).should(() => {
            expect(lib.getZoomScale(stage())).to.be.greaterThan(1);
            expect(stage().draggable()).to.equal(true);
          });
        },
      );
    });
  });

  it('keeps the stage fixed when Ctrl is released after zooming back to fit while held', () => {
    loadDist().then((lib) => {
      mountViewer(lib, { options: { enableSelection: true } }).then(
        ({ stage }) => {
          waitForShapes(stage, dummyShapes.length);
          cy.get(`#${containerId}`).trigger('wheel', { deltaY: -60 });
          cy.wrap(null).should(() => {
            expect(stage().draggable()).to.equal(true);
          });
          cy.get(`#${containerId}`).trigger('keydown', {
            key: 'Control',
            ctrlKey: true,
          });
          cy.get(`#${containerId}`)
            .trigger('wheel', { deltaY: 60 })
            .trigger('wheel', { deltaY: 60 });
          cy.get(`#${containerId}`).trigger('keyup', { key: 'Control' });
          cy.wrap(null).should(() => {
            expect(lib.getZoomScale(stage())).to.equal(1);
            expect(stage().draggable()).to.equal(false);
          });
        },
      );
    });
  });

  it('leaves selection mode when the window loses focus while Ctrl is held', () => {
    const onShapeMultiSelect = cy.spy().as('onShapeMultiSelect');
    loadDist().then((lib) => {
      mountViewer(lib, {
        options: { enableSelection: true },
        onShapeMultiSelect,
      }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.get(`#${containerId}`).trigger('wheel', { deltaY: -60 });
        cy.get(`#${containerId}`).trigger('keydown', {
          key: 'Control',
          ctrlKey: true,
        });
        cy.wrap(null).should(() => {
          expect(stage().draggable()).to.equal(false);
        });
        cy.window().then((win) => {
          win.dispatchEvent(new win.FocusEvent('blur'));
        });
        cy.wrap(null).should(() => {
          expect(stage().draggable()).to.equal(true);
        });
        // Back at fit, a drag must not start a selection anymore.
        cy.get(`#${containerId}`)
          .trigger('wheel', { deltaY: 60 })
          .trigger('wheel', { deltaY: 60 });
        cy.get(`#${containerId}`)
          .children()
          .trigger('mousedown', { which: 1, clientX: 10, clientY: 10 })
          .trigger('mousemove', { which: 1, clientX: 600, clientY: 300 })
          .trigger('mouseup');
        cy.wrap(null).then(() => {
          expect(stage().findOne('Rect')?.visible()).to.equal(false);
        });
        cy.get('@onShapeMultiSelect').should('not.have.been.called');
      });
    });
  });

  it('zooms in on wheel up, exposes the level through getZoomScale and respects the max', () => {
    loadDist().then((lib) => {
      mountViewer(lib, {
        options: { zoom: { modifier: 1.5, max: 2, defaultZoom: 1 } },
      }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          expect(lib.getZoomScale(stage())).to.equal(1);
        });
        cy.get(`#${containerId}`).trigger('wheel', { deltaY: -60 });
        cy.wrap(null).should(() => {
          expect(lib.getZoomScale(stage())).to.be.closeTo(1.5, 0.01);
        });
        cy.get(`#${containerId}`)
          .trigger('wheel', { deltaY: -60 })
          .trigger('wheel', { deltaY: -60 });
        cy.wrap(null).should(() => {
          expect(lib.getZoomScale(stage())).to.be.at.most(2);
        });
        cy.get(`#${containerId}`).trigger('wheel', { deltaY: 60 });
        cy.wrap(null).should(() => {
          expect(lib.getZoomScale(stage())).to.be.lessThan(2);
        });
      });
    });
  });

  it('applies customZoomLevel on mount', () => {
    loadDist().then((lib) => {
      mountViewer(lib, { customZoomLevel: 1.75 }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          expect(lib.getZoomScale(stage())).to.be.closeTo(1.75, 0.01);
        });
      });
    });
  });

  it('refits the image on resize instead of reapplying customZoomLevel', () => {
    loadDist().then((lib) => {
      mountViewer(lib, { customZoomLevel: 1.75 }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          expect(lib.getZoomScale(stage())).to.be.closeTo(1.75, 0.01);
        });
        cy.window().then((win) => {
          win.dispatchEvent(new win.Event('resize'));
        });
        // Not retried: the stage is at fit right after the resize, the bug
        // reapplied the level on the next render.
        cy.wait(200);
        cy.wrap(null).then(() => {
          expect(lib.getZoomScale(stage())).to.equal(1);
        });
      });
    });
  });

  it('reapplies customZoomLevel when a new image loads', () => {
    loadDist().then((lib) => {
      mountImageSwitcher(lib, [dummyImage, anotherDummyImage], 1.75).then(
        ({ stage }) => {
          waitForShapes(stage, dummyShapes.length);
          cy.window().then((win) => {
            win.dispatchEvent(new win.Event('resize'));
          });
          cy.wait(200);
          cy.wrap(null).then(() => {
            expect(lib.getZoomScale(stage())).to.equal(1);
          });
          cy.get('[data-cy="next-image"]').click();
          cy.wrap(null).should(() => {
            const image = stage().findOne('Image')?.getAttr('image') as
              HTMLImageElement | undefined;
            expect(image?.src).to.contain('another-demo.jpg');
            expect(lib.getZoomScale(stage())).to.be.closeTo(1.75, 0.01);
          });
        },
      );
    });
  });

  it('ignores a customZoomLevel of 0', () => {
    loadDist().then((lib) => {
      mountImageSwitcher(lib, [dummyImage], 1.75).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          expect(lib.getZoomScale(stage())).to.be.closeTo(1.75, 0.01);
        });
        cy.get('[data-cy="zero-zoom"]').click();
        cy.wait(200);
        cy.wrap(null).then(() => {
          expect(lib.getZoomScale(stage())).to.be.closeTo(1.75, 0.01);
        });
      });
    });
  });

  it('swaps the displayed image aspect ratio for a 90 degree orientation', () => {
    const imageRatio = (stage: Stage): number => {
      const image = stage.findOne('Image');
      if (image === undefined) {
        throw new Error('No image node on stage');
      }
      return image.width() / image.height();
    };
    loadDist().then((lib) => {
      let uprightRatio = 0;
      mountViewer(lib, { orientation: 0 }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          uprightRatio = imageRatio(stage());
          expect(uprightRatio).to.be.greaterThan(0);
        });
      });
      mountViewer(lib, { orientation: 90 }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          expect(imageRatio(stage())).to.be.closeTo(1 / uprightRatio, 0.05);
        });
      });
    });
  });

  it('lets consumers restyle shapes through setShapeConfig, drawShape and drawShapes', () => {
    loadDist().then((lib) => {
      mountViewer(lib).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).then(() => {
          const target = dummyShapes[0];
          if (target === undefined) {
            throw new Error('Missing fixture shape');
          }
          lib.setShapeConfig(stage(), target.id, { stroke: 'green' });
          expect(stage().findOne<Line>(`#${target.id}`)?.stroke()).to.equal(
            'green',
          );

          lib.drawShape(stage(), target.id, { stroke: 'blue' });
          expect(stage().findOne<Line>(`#${target.id}`)?.stroke()).to.equal(
            'blue',
          );

          lib.drawShapes(stage(), { strokeWidth: 7 });
          stage()
            .find<Line>('Line')
            .forEach((line) => {
              expect(line.strokeWidth()).to.equal(7);
            });
        });
      });
    });
  });

  it('logs an error rather than throwing when styling an unknown shape id', () => {
    loadDist().then((lib) => {
      mountViewer(lib).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.window().then((win) => {
          const consoleError = cy.spy(win.console, 'error');
          lib.setShapeConfig(stage(), 'does-not-exist', { stroke: 'red' });
          lib.drawShape(stage(), 'does-not-exist', { stroke: 'red' });
          expect(consoleError.callCount).to.equal(2);
        });
      });
    });
  });

  it('warns and skips malformed coordinates instead of breaking the whole layer', () => {
    const malformed: AnnotationShape = {
      id: 'malformed',
      coordinates: [[0.1, 0.1], [0.2], [0.2, 0.2, 0.3], [0.1, 0.2]],
    };
    loadDist().then((lib) => {
      cy.window().then((win) => {
        cy.spy(win.console, 'warn').as('consoleWarn');
      });
      mountViewer(lib, { shapes: [...dummyShapes, malformed] }).then(
        ({ stage }) => {
          waitForShapes(stage, dummyShapes.length + 1);
          cy.get('@consoleWarn').should('have.been.called');
        },
      );
    });
  });

  it('does not draw the shapes over the previous image while the next one loads', () => {
    // Assets served by the dev server are not interceptable: serve one
    // through a stubbed URL to slow it down.
    cy.intercept('GET', '/slow-image.jpg', (req) => {
      req.url = new URL(anotherDummyImage, req.url).href;
      req.on('response', (res) => {
        res.setDelay(1000);
      });
    });
    loadDist().then((lib) => {
      mountImageSwitcher(lib, [dummyImage, '/slow-image.jpg']).then(
        ({ stage }) => {
          waitForShapes(stage, dummyShapes.length);
          cy.get('[data-cy="next-image"]').click();
          cy.wrap(null).then(() => {
            expect(stage().find('Line')).to.have.length(0);
          });
          cy.wait(500);
          cy.wrap(null).then(() => {
            expect(stage().find('Line')).to.have.length(0);
          });
          waitForShapes(stage, dummyShapes.length);
          cy.wrap(null).should(() => {
            const image = stage().findOne('Image')?.getAttr('image') as
              HTMLImageElement | undefined;
            expect(image?.src).to.contain('/slow-image.jpg');
          });
        },
      );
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
      mountImageSwitcher(lib, [dummyImage, '/broken-image.jpg']).then(
        ({ stage }) => {
          waitForShapes(stage, dummyShapes.length);
          cy.get('[data-cy="next-image"]').click();
          cy.get('@consoleError').should(
            'have.been.calledWith',
            'AnnotationViewer : the image could not be loaded',
          );
          // A resize refits the previous image but must not bring the
          // shapes back over it.
          cy.window().then((win) => {
            win.dispatchEvent(new win.Event('resize'));
          });
          cy.wait(200);
          cy.wrap(null).then(() => {
            expect(stage().find('Line')).to.have.length(0);
          });
        },
      );
    });
  });

  it('redraws when an option that JSON cannot serialise changes', () => {
    const patterns = [new Image(), new Image()];
    loadDist().then((lib) => {
      mountOptionsSwitcher(lib, (step) => ({
        shapeConfig: { fillPatternImage: patterns[step] },
      })).then(({ stage }) => {
        cy.wrap(null).should(() => {
          expect(stage().findOne('Line')?.getAttr('fillPatternImage')).to.equal(
            patterns[0],
          );
        });
        cy.get('[data-cy="next-options"]').click();
        cy.wrap(null).should(() => {
          expect(stage().findOne('Line')?.getAttr('fillPatternImage')).to.equal(
            patterns[1],
          );
        });
      });
    });
  });

  it('accepts circular option values', () => {
    type Cyclic = { self?: Cyclic };
    const cyclic: Cyclic = {};
    cyclic.self = cyclic;
    loadDist().then((lib) => {
      mountViewer(lib, {
        options: { shapeConfig: { stroke: 'blue', cyclic } },
      }).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).should(() => {
          expect(stage().findOne('Line')?.getAttr('stroke')).to.equal('blue');
        });
      });
    });
  });

  it('keeps the drawn shapes when re-rendered with equal options and new callbacks', () => {
    loadDist().then((lib) => {
      mountOptionsSwitcher(lib, () => ({
        shapeConfig: { opacity: 0.4 },
        onClick: () => undefined,
      })).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
        cy.wrap(null).then(() => {
          const firstLine = stage().findOne('Line');
          cy.get('[data-cy="rerender"]').click();
          cy.wait(200);
          cy.wrap(null).then(() => {
            expect(stage().findOne('Line')).to.equal(firstLine);
          });
        });
      });
    });
  });

  it('drops the selection rectangle keys removed from selectionRectConfig', () => {
    const configs = [{ fill: 'green', stroke: 'black' }, { fill: 'green' }];
    loadDist().then((lib) => {
      mountOptionsSwitcher(lib, (step) => ({
        enableSelection: true,
        selectionRectConfig: configs[step],
      })).then(({ stage }) => {
        cy.wrap(null).should(() => {
          expect(stage().findOne('Rect')?.getAttr('stroke')).to.equal('black');
        });
        cy.get('[data-cy="next-options"]').click();
        cy.wrap(null).should(() => {
          const rect = stage().findOne('Rect');
          expect(rect?.getAttr('fill')).to.equal('green');
          expect(rect?.getAttr('stroke')).to.equal(undefined);
          expect(rect?.visible()).to.equal(false);
        });
      });
    });
  });

  it('removes its canvases from the DOM on unmount', () => {
    loadDist().then((lib) => {
      mountViewer(lib).then(({ stage }) => {
        waitForShapes(stage, dummyShapes.length);
      });
      cy.mount(<div data-cy="placeholder" />);
      cy.get('[data-cy="placeholder"]').should('exist');
      cy.get('canvas').should('have.length', 0);
    });
  });
});
