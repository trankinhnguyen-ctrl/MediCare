import { ErrorCode } from "../common/ErrorCode.js";

export interface ApiError {
  code: ErrorCode;
  message: string;
}