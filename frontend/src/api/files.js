const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

const parseJson = async (response) => {
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || "Request failed");
  }

  return payload;
};

export const getApiUrl = () => API_URL;

export const fetchFiles = async () => {
  const response = await fetch(`${API_URL}/files`);
  return parseJson(response);
};

export const uploadFile = async (file, onProgress) => {
  const formData = new FormData();
  formData.append("file", file);

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `${API_URL}/files`);

    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });

    request.addEventListener("load", async () => {
      try {
        const response = {
          ok: request.status >= 200 && request.status < 300,
          json: async () => (request.responseText ? JSON.parse(request.responseText) : {})
        };

        resolve(await parseJson(response));
      } catch (error) {
        reject(error);
      }
    });

    request.addEventListener("error", () => {
      reject(new Error("Upload failed. Please try again."));
    });

    request.send(formData);
  });
};

export const deleteFile = async (id) => {
  const response = await fetch(`${API_URL}/files/${id}`, {
    method: "DELETE"
  });

  return parseJson(response);
};

