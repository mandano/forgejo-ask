/** The part of a browser request the privacy checks look at. */
type RequestDto = {
  method: string;
  url: string;
};

export default RequestDto;
