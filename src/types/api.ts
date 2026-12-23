export type FieldError = {
  field: string
  message: string
}

/** Error body sent by the API (RFC 9457), with extra fields for some codes */
export type ProblemResponse = {
  status: number
  code: string
  detail?: string
  errors?: FieldError[]
  reference?: string
  [extra: string]: unknown
}

export type PageOf<T> = {
  content: T[]
  /** Starts at 0 */
  page: number
  size: number
  totalElements: number
  totalPages: number
}
