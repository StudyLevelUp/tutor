type FieldValue = string | number | boolean | null | undefined;

/**
 * openapi-fetch options for the API's multipart endpoints. `body` is the typed
 * request body (it keeps the call type-checked); what is actually sent is
 * FormData built from its fields, with the file under `file`. Empty values
 * are left out so the API applies its defaults.
 */
export function formUpload<Body extends Record<string, FieldValue>>(
  body: Body,
  file?: File | null,
) {
  return {
    body,
    bodySerializer: () => {
      const data = new FormData();
      for (const [name, value] of Object.entries(body)) {
        if (name === 'file' || value === null || value === undefined || value === '') continue;
        data.append(name, String(value));
      }
      if (file) data.append('file', file);
      return data;
    },
  };
}

/** A single-file upload (photos, thumbnails, PDFs). */
export function fileUpload(file: File) {
  return formUpload({ file: '' }, file);
}
