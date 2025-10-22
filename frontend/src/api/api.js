// frontend/src/api/api.js
// Prefer env-based base URL; in development, leave empty and use CRA proxy
export const BASE_URL = process.env.REACT_APP_API_BASE_URL || '';

export async function fetchAPI(endpoint, method = 'GET', body = null, token = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  };

  // Add authorization header if token is provided
  if (token) {
    options.headers.Authorization = `Bearer ${token}`;
  }

  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    const url = `${BASE_URL}${endpoint}`;
    const response = await fetch(url, options);

    // If backend sends non-JSON error page, handle gracefully
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      throw new Error(
        `Expected JSON but got non-JSON response (status ${response.status}) from ${url}. ` +
          `Snippet: ${text.slice(0, 120)}`
      );
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error('❌ API Error:', error);
    throw error;
  }
}
