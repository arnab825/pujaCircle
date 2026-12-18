import { Response } from 'express';

/**
 * ============================================================================
 * [ARCHITECTURAL LAYER: PRESENTATION / VIEW MODEL]
 * Module: Unified API JSON Response View
 * 
 * Enforces uniform, structured JSON payloads across all PujaCircle controllers:
 * - Success: { success: true, message: string, data?: T }
 * - Error:   { success: false, message: string, errors?: any }
 * ============================================================================
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  meta?: Record<string, any>;
  errors?: any;
}

export const sendSuccess = <T>(
  res: Response,
  message: string,
  data?: T,
  statusCode = 200,
  meta?: Record<string, any>
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
    ...(meta !== undefined ? { meta } : {}),
  } satisfies ApiResponse<T>);
};

export const sendError = (
  res: Response,
  message: string,
  statusCode = 400,
  errors?: any
): Response => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors !== undefined ? { errors } : {}),
  } satisfies ApiResponse);
};
