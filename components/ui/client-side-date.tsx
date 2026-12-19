import { useEffect, useState } from "react";

import { EMPTY_VALUE, formatTimestamp } from "@/lib/admin/format";

export function ClientSideDate({
  value,
}: {
  value: string | null | undefined;
}) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <span>{EMPTY_VALUE}</span>;
  }

  return <>{formatTimestamp(value)}</>;
}
