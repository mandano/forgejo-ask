import type ShippingRates from "../shipping/ShippingRates";

/** What a customer pays to send a parcel back. */
export default class ReturnLabel {
  public constructor(private readonly _rates: ShippingRates) {}

  public price(grams: number): number {
    return this._rates.costFor(grams);
  }
}
