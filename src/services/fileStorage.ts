import { supabase, supabaseStorageBucket } from "./supabase";

const databaseName = "investigation-whiteboard-files";
const storeName = "files";
const urlPrefix = "idb://";
const supabaseUrlPrefix = "supabase://";

type StoredFileRecord = {
  id: string;
  blob: Blob;
  name: string;
  mimeType: string;
  createdAt: string;
};

let databasePromise: Promise<IDBDatabase> | undefined;

export async function storeFile(file: File) {
  if (supabase) {
    const extension = file.name.includes(".") ? file.name.split(".").pop() : undefined;
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}${extension ? `.${extension}` : ""}`;
    const { error } = await supabase.storage.from(supabaseStorageBucket).upload(path, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

    if (!error) return `${supabaseUrlPrefix}${supabaseStorageBucket}/${path}`;
  }

  const id = `file-${crypto.randomUUID()}`;
  const record: StoredFileRecord = {
    id,
    blob: file,
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    createdAt: new Date().toISOString(),
  };

  await putRecord(record);
  return `${urlPrefix}${id}`;
}

export async function resolveStoredUrl(value?: string) {
  if (!value) return undefined;
  if (value.startsWith(supabaseUrlPrefix)) return resolveSupabaseUrl(value);
  if (!value.startsWith(urlPrefix)) return value;

  const record = await getRecord(value.slice(urlPrefix.length));
  return record ? URL.createObjectURL(record.blob) : undefined;
}

async function resolveSupabaseUrl(value: string) {
  if (!supabase) return undefined;

  const path = value.slice(supabaseUrlPrefix.length);
  const slashIndex = path.indexOf("/");
  if (slashIndex === -1) return undefined;

  const bucket = path.slice(0, slashIndex);
  const objectPath = path.slice(slashIndex + 1);
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(objectPath, 60 * 60);
  return error ? undefined : data.signedUrl;
}

function openDatabase() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);

      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(storeName)) {
          database.createObjectStore(storeName, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  return databasePromise;
}

async function putRecord(record: StoredFileRecord) {
  const database = await openDatabase();
  await runTransaction(database, "readwrite", (store) => store.put(record));
}

async function getRecord(id: string) {
  const database = await openDatabase();
  return runTransaction<StoredFileRecord | undefined>(database, "readonly", (store) => store.get(id));
}

function runTransaction<T>(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const request = operation(transaction.objectStore(storeName));

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.onerror = () => reject(transaction.error);
  });
}
