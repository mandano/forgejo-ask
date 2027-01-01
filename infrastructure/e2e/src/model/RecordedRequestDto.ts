/** A request the fake Messages API received, as the specs read it from `GET /__requests`. */
type RecordedRequestDto = {
  method: string;
  url: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
};

export default RecordedRequestDto;
