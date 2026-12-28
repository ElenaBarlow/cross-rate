export const getErrorMessage = (error, fallback) => (
  error instanceof Error && error.message ? error.message : fallback
);
