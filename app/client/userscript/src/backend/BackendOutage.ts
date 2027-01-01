/**
 * Why the backend gave no usable reply: no secret is stored, so it wasn't asked; it answered `401`;
 * no response came at all; or it answered something else that can't be used.
 */
type BackendOutage = "secret-missing" | "secret-rejected" | "unreachable" | "error";

export default BackendOutage;
