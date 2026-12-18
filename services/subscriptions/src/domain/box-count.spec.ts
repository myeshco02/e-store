import { BoxCount, BoxCountLimit } from './box-count.js';
import { InvalidBoxCountException } from './exceptions/subscription-exceptions.js';

describe('BoxCount', () => {
  it('of_wholePositiveNumber_keepsValue', () => {
    // Arrange & Act
    const count = BoxCount.of(2);

    // Assert
    expect(count.value).toBe(2);
  });

  it.each([0, -1, 1.5, Number.NaN])('of_%s_throwsInvalidBoxCount', (value) => {
    // Act
    const act = () => BoxCount.of(value);

    // Assert
    expect(act).toThrow(InvalidBoxCountException);
    expect(act).toThrow(
      expect.objectContaining({ code: 'invalid_box_count', value }),
    );
  });

  it('add_twoCounts_returnsNewSumAndKeepsOperands', () => {
    // Arrange
    const two = BoxCount.of(2);
    const three = BoxCount.of(3);

    // Act
    const sum = two.add(three);

    // Assert
    expect(sum.value).toBe(5);
    expect(two.value).toBe(2);
  });

  it.each([
    [11, 'True', true],
    [10, 'False', false],
  ])('exceeds_count%sWithLimitTen_returns%s', (value, _label, expected) => {
    // Arrange
    const limit = BoxCountLimit.of(10);

    // Act
    const exceeds = BoxCount.of(value).exceeds(limit);

    // Assert
    expect(exceeds).toBe(expected);
  });
});
