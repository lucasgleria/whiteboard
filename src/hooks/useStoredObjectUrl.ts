import { useEffect, useState } from "react";
import { resolveStoredUrl } from "../services/fileStorage";

export function useStoredObjectUrl(value?: string) {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;

    resolveStoredUrl(value).then((resolved) => {
      if (!active) {
        if (resolved?.startsWith("blob:")) URL.revokeObjectURL(resolved);
        return;
      }

      objectUrl = resolved?.startsWith("blob:") ? resolved : undefined;
      setUrl(resolved);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [value]);

  return url;
}
