const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4500';
const API_SERVER_SECRET = import.meta.env.VITE_API_SERVER_SECRET;
const SERVER_SECRET = import.meta.env.VITE_SERVER_SECRET;
const IMAGE_UPLOAD_URL = import.meta.env.VITE_IMAGE_UPLOAD_URL;
const IMAGE_UPLOAD_BUCKET = import.meta.env.VITE_IMAGE_UPLOAD_BUCKET;
const IMAGE_FILE_DATA_FIELD = import.meta.env.VITE_IMAGE_FILE_DATA_FIELD;
const IMAGE_FILE_NAME_FIELD = import.meta.env.VITE_IMAGE_FILE_NAME_FIELD;
const IMAGE_BUCKET_NAME_FIELD = import.meta.env.VITE_IMAGE_BUCKET_NAME_FIELD;

const normalizeError = async (response) => {
  let detail = '';
  let data = null;
  try {
    const body = await response.json();
    data = body?.data ?? null;
    detail = body?.message || body?.error || JSON.stringify(body);
  } catch {
    detail = await response.text();
  }
  const error = new Error(detail || `Request failed with ${response.status}`);
  error.statusCode = response.status;
  error.data = data;
  return error;
};

const request = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(SERVER_SECRET ? { 'server-secret': SERVER_SECRET } : {}),
      ...(API_SERVER_SECRET ? { 'api-server-secret': API_SERVER_SECRET } : {}),
      ...options.headers
    }
  });

  if (!response.ok) {
    throw await normalizeError(response);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};

const getData = (payload) => payload?.data ?? payload;

const listFrom = (payload) => {
  const data = getData(payload);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.docs)) return data.docs;
  if (Array.isArray(data?.results)) return data.results;
  return data ? [data] : [];
};

const firstWithId = (payload) => listFrom(payload).find((item) => getId(item)) || null;

const tryGet = async (paths) => {
  let lastError;
  for (const path of paths) {
    try {
      return await request(path);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
};

export const getId = (entity) =>
  entity?.id || entity?._id || entity?.outletAdminId || entity?.outletId || entity?.terminalMappingId;

export const createOutletAdmin = async ({ email, password }) => {
  try {
    const created = await request('/r/outlet-admins', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    const data = getData(created);
    return {
      raw: created,
      id: getId(data),
      email: data?.email || email
    };
  } catch (error) {
    if (error.statusCode === 409) {
      throw error;
    }
    const existing = await fetchOutletAdminByEmail(email);
    if (existing) {
      return existing;
    }
    throw error;
  }
};

export const fetchOutletAdminByEmail = async (email) => {
  const encodedEmail = encodeURIComponent(email);
  const response = await tryGet([
    `/r/outlet-admins?email=${encodedEmail}`,
    `/r/outlet-admins/by-email/${encodedEmail}`,
    `/r/outlet-admins/email/${encodedEmail}`
  ]);
  const entity = firstWithId(response);
  return entity
    ? {
        raw: entity,
        id: getId(entity),
        email: entity.email || email
      }
    : null;
};

export const checkCustomLink = async (customLink) => {
  const encodedLink = encodeURIComponent(customLink);
  try {
    const response = await tryGet([
      `/r/outlets?customLink=${encodedLink}`,
      `/r/outlets/custom-link/${encodedLink}`,
      `/r/outlets/link/${encodedLink}`
    ]);
    return firstWithId(response);
  } catch {
    return null;
  }
};

export const createOutlet = async (payload) => {
  const response = await request('/r/outlets', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return getData(response);
};

export const fetchOutletsByAdminId = async (outletAdminId) => {
  if (!outletAdminId) return [];
  const encodedId = encodeURIComponent(outletAdminId);
  const response = await tryGet([
    `/r/outlets?outletAdminId=${encodedId}`,
    `/r/outlets/by-admin/${encodedId}`,
    `/r/outlets/outlet-admin/${encodedId}`
  ]);
  return listFrom(response);
};

export const createTerminalMapping = async (payload) => {
  const response = await request('/r/terminal-mappings', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return getData(response);
};

export const fetchTerminalByOutletId = async (outletId) => {
  if (!outletId) return null;
  const encodedId = encodeURIComponent(outletId);
  const response = await request(`/r/terminal-mappings?outletId=${encodedId}`);
  return firstWithId(response);
};

export const createInventoryConfig = async (payload) => {
  const response = await request('/r/inventory/master/inv-config', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return getData(response);
};

export const fetchInvConfigByOutletId = async (outletId) => {
  if (!outletId) return null;
  const encodedId = encodeURIComponent(outletId);
  const response = await request(`/r/inventory/master/inv-config/outlet?outletId=${encodedId}`);
  return firstWithId(response);
};

export const fetchStaffByOutletId = async (outletId) => {
  if (!outletId) return [];
  const encodedId = encodeURIComponent(outletId);
  const response = await request(`/r/staff?outletId=${encodedId}`);
  return listFrom(response);
};

export const fetchUserById = async (userId) => {
  if (!userId) return null;
  const encodedId = encodeURIComponent(userId);
  const response = await request(`/r/users/${encodedId}`);
  return getData(response);
};

const normalizeText = (value) => String(value || '').trim().toLowerCase();

const getUserIdFromStaff = (staff) =>
  staff?.userId?._id || staff?.userId?.id || staff?.userId || staff?.user?._id || staff?.user?.id || null;

export const fetchSystemAdminDetails = async (outletId) => {
  const staff = await fetchStaffByOutletId(outletId);
  const systemAdminStaff =
    staff.find((item) => {
      const roleName = normalizeText(item.roleName).replace(/[_-]/g, ' ');
      const name = normalizeText(item.name);
      const nickname = normalizeText(item.nickname || item.nickName);
      return roleName === 'system admin' || name === 'system admin' || nickname === 'system admin';
    }) || staff.find((item) => getUserIdFromStaff(item));

  if (!systemAdminStaff) {
    return null;
  }

  const userId = getUserIdFromStaff(systemAdminStaff);
  const user = userId ? await fetchUserById(userId) : null;
  const details = {
    outletId,
    staffId: getId(systemAdminStaff),
    userId,
    name: user?.name || systemAdminStaff.name || '',
    phone: user?.phone || systemAdminStaff.phone || '',
    email: user?.email || systemAdminStaff.email || '',
    roleName: systemAdminStaff.roleName || '',
    staff: systemAdminStaff,
    user
  };

  return details;
};

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });

export const uploadImageToCloud = async (file, dataUrl) => {
  if (
    !IMAGE_UPLOAD_URL ||
    !IMAGE_UPLOAD_BUCKET ||
    !IMAGE_FILE_DATA_FIELD ||
    !IMAGE_FILE_NAME_FIELD ||
    !IMAGE_BUCKET_NAME_FIELD
  ) {
    throw new Error('Set image upload values in .env before uploading.');
  }

  try {
    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i += 1) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: file.type || 'image/jpeg' });
    const formData = new FormData();

    formData.append(IMAGE_FILE_DATA_FIELD, blob);
    formData.append(IMAGE_FILE_NAME_FIELD, crypto.randomUUID());
    formData.append(IMAGE_BUCKET_NAME_FIELD, IMAGE_UPLOAD_BUCKET);

    const response = await fetch(IMAGE_UPLOAD_URL, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const result = await response.json();
    return (
      result?.url ||
      result?.data?.url ||
      result?.data?.fileUrl ||
      result?.data?.imageUrl ||
      result?.data?.location ||
      null
    );
  } catch (error) {
    console.error('Image upload error:', error);
    return null;
  }
};

export const uploadOutletImage = async (file) => {
  const dataUrl = await readFileAsDataUrl(file);
  return uploadImageToCloud(file, dataUrl);
};
