import InvalidFieldError from "./InvalidFieldError";

/** Reads typed fields of an untrusted JSON object, or throws `InvalidFieldError` naming the field (`target.sha`). */
export default class JsonFields {
  public string(value: object, name: string, label = name): string {
    const field: unknown = Reflect.get(value, name);
    if (typeof field !== "string") {
      throw new InvalidFieldError(`${label} must be a string`);
    }

    return field;
  }

  public boolean(value: object, name: string, label = name): boolean {
    const field: unknown = Reflect.get(value, name);
    if (typeof field !== "boolean") {
      throw new InvalidFieldError(`${label} must be a boolean`);
    }

    return field;
  }

  public positiveInteger(value: object, name: string, label = name): number {
    const field: unknown = Reflect.get(value, name);
    if (typeof field !== "number" || !Number.isInteger(field) || field < 1) {
      throw new InvalidFieldError(`${label} must be a positive integer`);
    }

    return field;
  }

  /** Whether the field is missing or JSON `null`. */
  public isMissing(value: object, name: string): boolean {
    const field: unknown = Reflect.get(value, name);
    return field === undefined || field === null;
  }
}
