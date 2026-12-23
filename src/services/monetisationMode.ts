/**
 * Simulated adverts and purchases exist only in development, or in a build made with
 * VITE_MOCK_MONETISATION=true. A normal production build never gives paid items away.
 */
export const MOCK_MONETISATION = import.meta.env.DEV || import.meta.env.VITE_MOCK_MONETISATION === 'true'
