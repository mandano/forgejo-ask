type TransportRequestDto = {
  method: "GET" | "POST" | "DELETE";
  url: string;
  headers: Record<string, string>;
  /** Missing for a `GET` or `DELETE`. */
  body?: string;
};

export default TransportRequestDto;
