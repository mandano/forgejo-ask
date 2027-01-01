import type ShippingRates from "../shipping/ShippingRates";

export default class Checkout {
  public constructor(private readonly _rates: ShippingRates) {}

  public total(itemCents: number, grams: number): number {
    return itemCents + this._rates.costFor(grams / 1000);
  }
}
