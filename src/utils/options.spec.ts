import { areOptionsEqual, isSameOptionValue } from '@/utils/options';

describe('isSameOptionValue', () => {
  it('compares plain objects and arrays by content', () => {
    expect(
      isSameOptionValue(
        { stroke: 'red', dash: [1, 2], nested: { a: 1 } },
        { stroke: 'red', dash: [1, 2], nested: { a: 1 } },
      ),
    ).to.equal(true);
    expect(isSameOptionValue({ dash: [1, 2] }, { dash: [1, 3] })).to.equal(
      false,
    );
    expect(isSameOptionValue({ a: 1, b: 2 }, { a: 1 })).to.equal(false);
    expect(isSameOptionValue({ a: undefined }, { b: undefined })).to.equal(
      false,
    );
    expect(isSameOptionValue([1], { 0: 1 })).to.equal(false);
  });

  it('compares functions and images by reference', () => {
    const fn = (): void => undefined;
    const image = new Image();
    expect(isSameOptionValue({ fn, image }, { fn, image })).to.equal(true);
    expect(isSameOptionValue({ fn }, { fn: (): void => undefined })).to.equal(
      false,
    );
    expect(isSameOptionValue({ image }, { image: new Image() })).to.equal(
      false,
    );
  });

  it('does not throw on circular values', () => {
    type Cyclic = { name: string; self?: Cyclic };
    const a: Cyclic = { name: 'a' };
    a.self = a;
    const b: Cyclic = { name: 'a' };
    b.self = b;
    const c: Cyclic = { name: 'c' };
    c.self = c;
    expect(isSameOptionValue(a, b)).to.equal(true);
    expect(isSameOptionValue(a, c)).to.equal(false);
  });
});

describe('areOptionsEqual', () => {
  it('skips the ignored top-level keys', () => {
    const a = { onClick: (): void => undefined, shapeConfig: { opacity: 1 } };
    const b = { onClick: (): void => undefined, shapeConfig: { opacity: 1 } };
    expect(areOptionsEqual(a, b)).to.equal(false);
    expect(areOptionsEqual(a, b, ['onClick'])).to.equal(true);
    expect(
      areOptionsEqual(a, { ...b, shapeConfig: { opacity: 0.5 } }, ['onClick']),
    ).to.equal(false);
  });
});
