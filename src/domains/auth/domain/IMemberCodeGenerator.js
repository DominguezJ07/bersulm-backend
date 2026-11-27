/**
 * Port interface for member code generator.
 */
export class IMemberCodeGenerator {
  /**
   * Generates the next sequential unique member code.
   * @returns {Promise<string>}
   */
  async next() {
    throw new Error('Method not implemented');
  }
}
