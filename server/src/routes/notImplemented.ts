import type { Response } from "express";
import type { NotImplementedResponse } from "../contracts/api";

export function sendNotImplemented(
  response: Response<NotImplementedResponse>,
  endpoint: string,
  message: string,
) {
  response.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message,
      endpoint,
    },
  });
}
