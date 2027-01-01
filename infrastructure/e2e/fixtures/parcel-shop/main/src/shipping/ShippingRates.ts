/** Shipping prices in cents, by weight in grams. */
export default class ShippingRates {
  public costFor(weight: number): number {
    return weight <= 2000 ? 499 : 899;
  }
}
