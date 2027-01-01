/** Shipping prices in cents, by weight in kilograms. */
export default class ShippingRates {
  private static readonly BULKY = 1899;
  private static readonly BANDS = [
    { upTo: 2, cents: 499 },
    { upTo: 5, cents: 699 },
    { upTo: 10, cents: 899 },
  ];

  public costFor(weight: number): number {
    const band = ShippingRates.BANDS.find((entry) => weight <= entry.upTo);
    return band === undefined ? ShippingRates.BULKY : band.cents;
  }
}
