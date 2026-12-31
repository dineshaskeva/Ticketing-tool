import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

/**
 * Base RTK Query API. The app still runs on local demo data, so there are no endpoints yet;
 * add them with `ticketingApi.injectEndpoints` when the backend is ready.
 */
export const ticketingApi = createApi({
  reducerPath: 'ticketingApi',
  baseQuery: fetchBaseQuery({ baseUrl: import.meta.env.VITE_API_BASE_URL || '/api' }),
  endpoints: () => ({}),
})
