// Longer than the e2e Forgejo's MAX_GIT_DIFF_LINES (30), so its diff loads only on "Load diff".
export default class Calendar {
  public static readonly MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  public static readonly DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  public monthName(month: number): string {
    const name = Calendar.MONTHS[month - 1];
    if (name === undefined) {
      throw new Error(`No month ${month}`);
    }

    return name;
  }

  public dayName(day: number): string {
    const name = Calendar.DAYS[day - 1];
    if (name === undefined) {
      throw new Error(`No day ${day}`);
    }

    return name;
  }

  public isLeapYear(year: number): boolean {
    if (year % 400 === 0) {
      return true;
    }

    if (year % 100 === 0) {
      return false;
    }

    return year % 4 === 0;
  }

  public daysInFebruary(year: number): number {
    return this.isLeapYear(year) ? 29 : 28;
  }
}
