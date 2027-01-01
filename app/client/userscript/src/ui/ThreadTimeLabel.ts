/** A stored ISO time as `YYYY-MM-DD HH:MM` in the browser's time zone; an unreadable time is shown as stored. */
export default class ThreadTimeLabel {
  public format(iso: string): string {
    const time = new Date(iso);
    if (Number.isNaN(time.getTime())) {
      return iso;
    }

    const month = this.pad(time.getMonth() + 1);
    const day = this.pad(time.getDate());
    const hours = this.pad(time.getHours());
    const minutes = this.pad(time.getMinutes());
    return `${time.getFullYear()}-${month}-${day} ${hours}:${minutes}`;
  }

  private pad(value: number): string {
    return String(value).padStart(2, "0");
  }
}
