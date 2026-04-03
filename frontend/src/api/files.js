const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const TOKEN_KEY = "file-vault-token";

const parseJson = async (response) => {
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(payload.message || "Request failed");
    error.status = response.status;
    throw error;
  }

  return payload;
};

const request = async (path, { method = "GET", body, token } = {}) => {
  const headers = {};

  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
    });

    return parseJson(response);
  } catch (error) {
    if (typeof error.status !== "number") {
      error.isNetworkError = true;
    }

    throw error;
  }
};

export const defaultDemoAccount = {
  username: "reviewer",
  password: "reviewer123"
};

export const getStoredToken = () => window.localStorage.getItem(TOKEN_KEY) || "";
export const setStoredToken = (token) => window.localStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = () => window.localStorage.removeItem(TOKEN_KEY);

export const signup = async (credentials) => request("/auth/signup", { method: "POST", body: credentials });
export const login = async (credentials) => request("/auth/login", { method: "POST", body: credentials });
export const fetchDemoCredentials = async () => request("/auth/demo");
export const fetchCurrentUser = async (token) => request("/auth/me", { token });
export const logout = async (token) => request("/auth/logout", { method: "POST", token });

export const fetchFolders = async (token) => request("/folders", { token });
export const createFolder = async (payload, token) =>
  request("/folders", { method: "POST", body: payload, token });

export const fetchFiles = async (token, folderId = "") => {
  const query = folderId ? `?folderId=${encodeURIComponent(folderId)}` : "";
  return request(`/files${query}`, { token });
};

export const uploadFile = async ({ file, folderId, token, onProgress }) => {
  const formData = new FormData();
  formData.append("file", file);

  if (folderId) {
    formData.append("folderId", folderId);
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/files`);

    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });

    xhr.addEventListener("load", async () => {
      try {
        const response = {
          ok: xhr.status >= 200 && xhr.status < 300,
          json: async () => (xhr.responseText ? JSON.parse(xhr.responseText) : {})
        };

        resolve(await parseJson(response));
      } catch (error) {
        reject(error);
      }
    });

    xhr.addEventListener("error", () => {
      reject(new Error("Upload failed. Please try again."));
    });

    xhr.send(formData);
  });
};

export const deleteFile = async (id, token) =>
  request(`/files/${id}`, {
    method: "DELETE",
    token
  });
