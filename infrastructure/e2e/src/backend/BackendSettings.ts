type BackendSettings = {
  port: number;
  secret: string;
  /** The Forgejo origin the backend accepts requests from (CORS). */
  allowedOrigin: string;
  /** The fake Messages API's base URL. */
  modelUrl: string;
  /** A scratch folder: the backend's data and its $HOME. */
  dataDir: string;
};

export default BackendSettings;
